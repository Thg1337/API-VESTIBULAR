"""Extrator local das provas objetivas do Vestibular FGV.

Le um PDF oficial (ou um PDF extraido de um ZIP oficial), reconstrui as
questoes por coluna e associa os textos de apoio que aparecem antes delas.
O PDF e o gabarito sao apagados depois da importacao; apenas o JSON passa
para o importador.

Uso:
  python extract_fgv.py --pdf data/tmp/T2OBJ-T01.pdf \
    --gabarito-pdf data/tmp/fgv_gabarito.pdf --out data/tmp/fgv.json \
    --year 2027 --day 1 --url https://.../rm-t01.zip --version 1
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

SECTION_AREAS = {
    "Matemática": "matematica",
    "Língua Portuguesa": "linguagens",
    "Inglês": "linguagens",
    "Ciências Humanas": "humanas",
}
LANGUAGES = {"Inglês": "ingles", "Língua Portuguesa": "portugues"}
HEADER_PREFIXES = (
    "VESTIBULAR UNIFICADO FGV",
    "FGV Conhecimento",
    "Turno 2 - Prova Objetiva",
    "Tipo 1 – T2OBJ",
)
PASSAGE_MARKER = re.compile(
    r"^Texto para (?:as questões de (\d+) a (\d+)|as próximas (\d+) questões)\.?",
    re.IGNORECASE,
)
PASSAGE_MARKER_ANYWHERE = re.compile(
    r"Texto para (?:as questões de \d+ a \d+|as próximas \d+ questões)\.?",
    re.IGNORECASE,
)
QUESTION_START = re.compile(r"^(\d{1,2})(?:\s+|$)(.*)$", re.DOTALL)
OPTION_START = re.compile(r"\(([A-E])\)\s*")
MATH_FIXES: dict[int, tuple[tuple[str, str], ...]] = {
    # Transcricao conferida no PDF oficial: o simbolo de grau esta em
    # sobrescrito e o extrator lineariza como "o"; as alternativas trazem
    # um ponto duplicado.
    5: ((r"(\d+)o\.*", r"\1°."),),
    # O expoente 2 esta em sobrescrito no PDF.
    10: ((r"seno\(𝑥2\)", "seno(𝑥²)"), ("0 < 𝑥< 4", "0 < 𝑥 < 4")),
    # A formula tem fracao empilhada e subscritos; a linearizacao do PDF
    # perde a barra da fracao. Transcricao conferida visualmente.
    12: (
        ("𝑣𝑎𝑙𝑣𝑜", "v_alvo"),
        (
            re.escape("𝑓𝑒𝑐𝑜= 𝑓𝑒𝑚𝑖𝑡𝑖𝑑𝑎(340 + v_alvo 340 −v_alvo )"),
            "f_eco = f_emitida (340 + v_alvo)/(340 − v_alvo)",
        ),
    ),
}


def clean_line(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def block_lines(block: dict) -> list[str]:
    lines: list[str] = []
    for line in block["lines"]:
        text = clean_line("".join(span["text"] for span in line["spans"]))
        if text:
            lines.append(text)
    return lines


def block_text(block: dict) -> str:
    return " ".join(block_lines(block))


def parse_answers(pdf_path: Path, version: int) -> dict[int, str | None]:
    with pymupdf.open(pdf_path) as document:
        if not 1 <= version <= document.page_count:
            raise SystemExit(f"Versao {version} fora do gabarito com {document.page_count} paginas")
        page = document[version - 1]
        tokens: list[str] = []
        for line in page.get_text().splitlines():
            token = line.strip()
            if re.fullmatch(r"[A-E*]", token):
                tokens.append(token)
    if len(tokens) < 60:
        raise SystemExit(f"Gabarito incompleto na versao {version}: {len(tokens)} respostas")
    return {number: (None if token == "*" else token) for number, token in enumerate(tokens[:60], 1)}


def collect_pages(pdf_path: Path) -> list[list[tuple[float, float, str]]]:
    """Devolve, por pagina, blocos em ordem de leitura (coluna esquerda e direita)."""
    pages: list[list[tuple[float, float, str]]] = []
    with pymupdf.open(pdf_path) as document:
        started = False
        for page in document:
            blocks: list[tuple[float, float, str]] = []
            for block in page.get_text("dict")["blocks"]:
                if block["type"] != 0:
                    continue
                y0 = block["bbox"][1]
                if y0 < 56 or y0 > 786:
                    continue
                text = block_text(block)
                if not text:
                    continue
                if any(text.startswith(prefix) for prefix in HEADER_PREFIXES):
                    continue
                blocks.append((block["bbox"][0], y0, text))
            if not started:
                if any(text in SECTION_AREAS for _, _, text in blocks):
                    started = True
                else:
                    continue
            left = [item for item in blocks if item[0] < 300]
            right = [item for item in blocks if item[0] >= 300]
            ordered = sorted(left, key=lambda item: item[1]) + sorted(right, key=lambda item: item[1])
            pages.append(ordered)
    return pages


def strip_passage_marker(text: str) -> str:
    return PASSAGE_MARKER.sub("", text).strip()


def extract(pdf_path: Path, answers: dict[int, str | None]) -> list[dict]:
    pages = collect_pages(pdf_path)
    questions: dict[int, dict] = {}
    passage: list[str] = []
    section: str | None = None
    language: str | None = None
    current: int | None = None

    for page_number, blocks in enumerate(pages, 1):
        column: int | None = None
        new_column = True
        for x, y, text in blocks:
            this_column = 0 if x < 300 else 1
            if column is None or this_column != column:
                current = None
                column = this_column
                new_column = True

            is_section = text in SECTION_AREAS
            match = QUESTION_START.match(text)
            is_question = bool(match and 1 <= int(match.group(1)) <= 60)

            if new_column:
                if not is_question and not is_section:
                    passage = []
                new_column = False

            if is_section:
                section = SECTION_AREAS[text]
                language = LANGUAGES.get(text)
                passage = []
                current = None
                continue

            marker_anywhere = PASSAGE_MARKER_ANYWHERE.search(text)
            if marker_anywhere:
                prefix = text[: marker_anywhere.start()].strip()
                if prefix and current is not None:
                    questions[current]["lines"].append(prefix)
                current = None
                passage = []
                continue

            if match:
                number = int(match.group(1))
                if 1 <= number <= 60 and number not in questions:
                    current = number
                    questions[number] = {
                        "number": number,
                        "page": page_number,
                        "section": section,
                        "language": language,
                        "passage": strip_passage_marker(" ".join(passage)),
                        "lines": [],
                    }
                    rest = clean_line(match.group(2))
                    if rest:
                        questions[number]["lines"].append(rest)
                    continue

            if current is not None:
                questions[current]["lines"].append(text)
            else:
                passage.append(strip_passage_marker(text))
        current = None
        column = None

    # O texto de apoio de q17-q22 comeca na coluna direita da pagina 8 sem o
    # marcador "Texto para...". As questoes 18-22 herdam o mesmo texto de q17.
    article = questions.get(17, {}).get("passage", "")
    for number in range(18, 23):
        if number in questions and not questions[number]["passage"]:
            questions[number]["passage"] = article

    result: list[dict] = []
    for number in range(1, 61):
        question = questions.get(number)
        if question is None:
            raise SystemExit(f"Questao {number} nao encontrada")
        body = "\n".join(question["lines"]).strip()
        parts = OPTION_START.split(body)
        if len(parts) < 3:
            raise SystemExit(f"Questao {number} sem alternativas: {body[:160]!r}")
        stem = re.sub(r"\s+", " ", parts[0]).strip()
        alternatives: list[dict[str, str]] = []
        for index in range(1, len(parts), 2):
            letter = parts[index]
            text = parts[index + 1] if index + 1 < len(parts) else ""
            text = re.sub(r"\s+", " ", text).strip()
            alternatives.append({"letter": letter, "text": text})
        if len(alternatives) != 5:
            raise SystemExit(f"Questao {number} com {len(alternatives)} alternativas")
        for pattern, replacement in MATH_FIXES.get(number, ()):
            stem = re.sub(pattern, replacement, stem)
            for alternative in alternatives:
                alternative["text"] = re.sub(pattern, replacement, alternative["text"])
        if not question["passage"] and question["section"] is None:
            raise SystemExit(f"Questao {number} sem area")
        statement = stem
        if question["passage"]:
            statement = f"{question['passage']}\n\n{stem}"
        answer = answers.get(number)
        result.append(
            {
                "number": number,
                "area": question["section"] or "indefinida",
                "language": question["language"],
                "phase": "objetiva",
                "questionType": "multipla_escolha",
                "statementMarkdown": statement,
                "alternatives": alternatives,
                "answer": answer,
                "anuladaOficial": answer is None,
                "answerVerified": True,
                "extractionConfidence": 0.9,
                "hasImage": False,
            }
        )
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--gabarito-pdf", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--version", type=int, default=1)
    args = parser.parse_args()

    answers = parse_answers(args.gabarito_pdf, args.version)
    questions = extract(args.pdf, answers)
    pdf_hash = hashlib.sha256(args.pdf.read_bytes()).hexdigest()
    with pymupdf.open(args.pdf) as document:
        pages = document.page_count
    payload = {
        "year": args.year,
        "day": args.day,
        "institution": {
            "slug": "fgv",
            "name": "FGV",
            "sourceSite": "https://vestibular.fgv.br/",
        },
        "sourceDocument": {
            "url": args.url,
            "sha256": pdf_hash,
            "kind": "prova",
            "format": "zip" if args.url.lower().endswith(".zip") else "pdf",
            "pages": pages,
        },
        "questions": questions,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"ano={args.year} dia={args.day} questoes={len(questions)} "
        f"gabaritos={sum(1 for q in questions if q['answer'])} "
        f"anuladas={sum(1 for q in questions if q['anuladaOficial'])}"
    )


if __name__ == "__main__":
    main()
