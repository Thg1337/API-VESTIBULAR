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
import zipfile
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
    r"^Texto para\b.*?quest(?:ões|ão)(?:\s+de\s+\d+\s+a\s+\d+)?[.:]?",
    re.IGNORECASE,
)
PASSAGE_MARKER_ANYWHERE = re.compile(
    r"\bTexto para\b.*?quest(?:ões|ão)(?:\s+de\s+\d+\s+a\s+\d+)?",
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
MATH_FIXES_BY_YEAR: dict[int, dict[int, tuple[tuple[str, str], ...]]] = {
    2027: MATH_FIXES,
    2026: {
        # Expoentes sobrescritos em "X2, Y2 e Z2".
        6: ((r"\bX2\b", "X²"), (r"\bY2\b", "Y²"), (r"\bZ2\b", "Z²")),
        # Tabela 3x3 linearizada pelo extrator; reconstruida como tabela markdown.
        2: (
            (
                re.escape(
                    "progressões aritméticas: A 12 16 18 B C D X 32 O valor de X é:"
                ),
                "progressões aritméticas:\n\n"
                "| | | |\n"
                "|---|---|---|\n"
                "| A | 12 | 16 |\n"
                "| 18 | B | C |\n"
                "| D | X | 32 |\n\n"
                "O valor de X é:",
            ),
        ),
        # Tabela de resultados do torneio, tambem linearizada.
        7: (
            (
                re.escape(
                    "Jogadora Resultados Carla 110010 Drica 100111 Érica 001001 "
                    "Fernanda ****** Os resultados de Fernanda foram:"
                ),
                "\n\n| Jogadora | Resultados |\n"
                "|---|---|\n"
                "| Carla | 110010 |\n"
                "| Drica | 100111 |\n"
                "| Érica | 001001 |\n"
                "| Fernanda | ****** |\n\n"
                "Os resultados de Fernanda foram:",
            ),
        ),
        # Formula de log e expoentes sobrescritos nas alternativas.
        13: (
            (re.escape("𝐿= 10 ⋅𝑙𝑜𝑔10 ( 𝐼 𝐼0)"), "L = 10 · log10(I/I0)"),
            ("𝐿𝑅=120 dB", "L_R = 120 dB"),
            ("𝐿𝐵=60 dB", "L_B = 60 dB"),
            ("𝐼𝑅", "I_R"),
            ("𝐼𝐵", "I_B"),
            ("𝐼0", "I0"),
            ("𝐼", "I"),
            (re.escape("(W/m2)"), "(W/m²)"),
            ("W/m2", "W/m²"),
            (r"^102;?$", "10²;"),
            (r"^103;?$", "10³;"),
            (r"^104;?$", "10⁴;"),
            (r"^105;?$", "10⁵;"),
            (r"^106[.;]?$", "10⁶."),
        ),
        # Formula do modelo sazonal; a fracao empilhada foi linearizada sem a barra.
        15: (
            (
                re.escape("2⋅𝜋⋅𝑡 O modelo 𝑃(𝑡) = 𝐴⋅cos( 12 ) + 𝐵"),
                "O modelo P(t) = A · cos(2πt/12) + B",
            ),
            ("𝑡", "t"),
            ("𝐴", "A"),
            ("𝐵", "B"),
        ),
    },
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


def block_segments(block: dict) -> list[tuple[float, str]]:
    """Separa um bloco quando uma linha contem apenas o numero da questao.

    Em alguns cadernos o numero da questao fica na mesma block da alternativa
    anterior; sem essa separacao a questao seguinte e absorvida pela anterior.
    """
    segments: list[tuple[float, str]] = []
    current: list[str] = []
    current_y = block["bbox"][1]
    for line in block["lines"]:
        text = clean_line("".join(span["text"] for span in line["spans"]))
        if not text:
            continue
        if re.fullmatch(r"\d{1,2}", text) and 1 <= int(text) <= 60:
            if current:
                segments.append((current_y, " ".join(current)))
            current = [text]
            current_y = line["bbox"][1]
        else:
            current.append(text)
    if current:
        segments.append((current_y, " ".join(current)))
    return segments


def answers_from_document(document: pymupdf.Document, version: int) -> dict[int, str | None]:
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


def parse_answers(pdf_path: Path, version: int) -> dict[int, str | None]:
    with pymupdf.open(pdf_path) as document:
        return answers_from_document(document, version)


def parse_answers_zip(zip_path: Path, member: str | None, version: int) -> dict[int, str | None]:
    with zipfile.ZipFile(zip_path) as archive:
        if member is None:
            candidates = [name for name in archive.namelist() if "Gabarito" in name]
            if len(candidates) != 1:
                raise SystemExit(f"Esperava 1 gabarito no ZIP; encontrei {len(candidates)}")
            member = candidates[0]
        data = archive.read(member)
    with pymupdf.open(stream=data, filetype="pdf") as document:
        return answers_from_document(document, version)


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
                segments = block_segments(block)
                if not segments:
                    continue
                for segment_y, text in segments:
                    if any(text.startswith(prefix) for prefix in HEADER_PREFIXES):
                        continue
                    blocks.append((block["bbox"][0], segment_y, text))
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


def extract(pdf_path: Path, answers: dict[int, str | None], year: int) -> list[dict]:
    pages = collect_pages(pdf_path)
    questions: dict[int, dict] = {}
    passage: list[str] = []
    section: str | None = None
    language: str | None = None
    current: int | None = None
    fixes = MATH_FIXES_BY_YEAR.get(year, {})

    for page_number, blocks in enumerate(pages, 1):
        for x, y, text in blocks:
            is_section = text in SECTION_AREAS
            match = QUESTION_START.match(text)
            number = int(match.group(1)) if match else None
            expected = len(questions) + 1
            is_question = bool(
                match and number is not None and 1 <= number <= 60 and number == expected
            )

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
                suffix = text[marker_anywhere.end() :].strip().lstrip(" .;:")
                current = None
                passage = [suffix] if suffix else []
                continue

            if is_question and match and number is not None:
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
        for pattern, replacement in fixes.get(number, ()):
            stem = re.sub(pattern, replacement, stem)
            for alternative in alternatives:
                alternative["text"] = re.sub(pattern, replacement, alternative["text"])
        if not question["passage"] and question["section"] is None:
            raise SystemExit(f"Questao {number} sem area")
        statement = stem
        if question["passage"]:
            passage_text = re.sub(
                r"^(\d+)\.\s", r"\1\\. ", strip_passage_marker(question["passage"])
            )
            statement = f"{passage_text}\n\n{stem}"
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
    gabarito = parser.add_mutually_exclusive_group(required=True)
    gabarito.add_argument("--gabarito-pdf", type=Path)
    gabarito.add_argument("--gabarito-zip", type=Path)
    parser.add_argument("--gabarito-member", default=None)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--version", type=int, default=1)
    args = parser.parse_args()

    if args.gabarito_zip is not None:
        answers = parse_answers_zip(args.gabarito_zip, args.gabarito_member, args.version)
    else:
        answers = parse_answers(args.gabarito_pdf, args.version)
    questions = extract(args.pdf, answers, args.year)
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
