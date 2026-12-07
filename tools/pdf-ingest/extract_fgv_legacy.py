"""Extrator de provas FGV no layout antigo (sem numeracao de questoes).

Reconstroi os 60 blocos pela posicao das alternativas A-E, na ordem de
leitura, e usa o gabarito oficial (PDF de respostas ou sequencia informada).
Nao faz revisao manual: o texto fica como extraido e a revisao permanece
pendente.

Uso:
  python extract_fgv_legacy.py --pdf data/tmp/prova.pdf \
    --gabarito-pdf data/tmp/gabarito.pdf --out data/tmp/fgv.json \
    --year 2024 --day 2 --url https://.../arquivo.zip
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

ALT_RE = re.compile(r"^([A-E])(?:\s|$)")
SECTION_HEADERS = {
    "MATEMÁTICA",
    "LÍNGUA PORTUGUESA",
    "INGLÊS",
    "CIÊNCIAS HUMANAS",
}
HEADER_PREFIXES = (
    "VESTIBULAR",
    "FGV Conhecimento",
    "Turno",
    "Tipo",
    "Prova",
)
MATH_SYMBOLS = {
    "\x03": "(",
    "\x04": ")",
    "\x05": "(",
    "\x06": ")",
    "\x08": "",
}


def is_alt(line: dict) -> bool:
    return (
        "BoldCond" in line["font"]
        and ALT_RE.match(line["text"]) is not None
        and (20 <= line["x"] <= 60 or 300 <= line["x"] <= 340)
    )


def line_text(line: dict) -> str:
    spans = line["spans"]
    if not spans:
        return ""
    base = max(span["size"] for span in spans)
    baseline = max(span["origin"][1] for span in spans)
    pieces: list[str] = []
    for span in spans:
        value = "".join(MATH_SYMBOLS.get(char, char) for char in span["text"])
        if (
            span["size"] < base * 0.9
            and span["origin"][1] < baseline - 2
            and value.strip()
            and not value.strip().startswith("^")
        ):
            pieces.append("^" + value.strip())
        else:
            pieces.append(value)
    return "".join(pieces).strip()


def extract_lines(pdf_path: Path) -> list[dict]:
    lines: list[dict] = []
    with pymupdf.open(pdf_path) as doc:
        # Comeca na pagina do primeiro cabecalho de secao (ou da primeira
        # alternativa, se o cabecalho nao estiver na camada de texto).
        start_page = 0
        first_alt_page = None
        for pno, page in enumerate(doc):
            for block in page.get_text("dict")["blocks"]:
                if block.get("type") != 0:
                    continue
                for line in block["lines"]:
                    raw = "".join(span["text"] for span in line["spans"]).strip()
                    if raw.upper() in SECTION_HEADERS and start_page == 0:
                        start_page = pno
                    if first_alt_page is None:
                        first = line["spans"][0]["font"] if line["spans"] else ""
                        if "BoldCond" in first and ALT_RE.match(raw):
                            first_alt_page = pno
        if start_page == 0 and first_alt_page is not None:
            start_page = first_alt_page

        for pno in range(start_page, doc.page_count):
            page = doc[pno]
            for block_index, block in enumerate(page.get_text("dict")["blocks"]):
                if block.get("type") != 0:
                    continue
                for line_index, line in enumerate(block["lines"]):
                    spans = line["spans"]
                    if not spans:
                        continue
                    raw = "".join(span["text"] for span in spans).strip()
                    if not raw:
                        continue
                    bbox = line["bbox"]
                    if bbox[1] < 56 or bbox[1] > 786:
                        continue
                    if raw.isdigit() and bbox[1] > 780:
                        continue
                    if raw in {"=", "-", "_"} and bbox[1] > 740:
                        continue
                    if raw.upper() in SECTION_HEADERS:
                        continue
                    if any(raw.startswith(prefix) for prefix in HEADER_PREFIXES):
                        continue
                    if raw.lower().startswith("fim da prova"):
                        continue
                    text = line_text(line)
                    if not text:
                        continue
                    lines.append(
                        {
                            "page": pno + 1,
                            "block": block_index,
                            "line": line_index,
                            "x": bbox[0],
                            "y0": bbox[1],
                            "y1": bbox[3],
                            "col": 0 if bbox[0] < 300 else 1,
                            "font": spans[0]["font"],
                            "text": text,
                            "alt": is_alt(
                                {
                                    "font": spans[0]["font"],
                                    "text": text,
                                    "x": bbox[0],
                                }
                            ),
                        }
                    )
    lines.sort(
        key=lambda item: (
            item["page"],
            item["col"],
            item["block"],
            item["line"],
            item["y0"],
        )
    )
    return lines


def separator(previous: dict, current: dict, gap_limit: int) -> str:
    if current["page"] != previous["page"] or current["col"] != previous["col"]:
        return "\n\n"
    if (
        current["block"] == previous["block"]
        and current["line"] == previous["line"] + 1
        and current["y0"] < previous["y1"] - 2
    ):
        return "/"
    gap = current["y0"] - previous["y1"]
    return "\n\n" if gap > gap_limit else " "


def join_lines(lines: list[dict]) -> str:
    parts: list[str] = []
    for index, line in enumerate(lines):
        if index:
            parts.append(separator(lines[index - 1], line, 18))
        parts.append(line["text"])
    text = "".join(parts)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def alternative_text(lines: list[dict], index: int, stop: int) -> str:
    line = lines[index]
    text = line["text"]
    match = ALT_RE.match(text)
    if match:
        text = text[match.end() :].strip()
    pieces = [text] if text else []
    cursor = index
    while cursor + 1 < stop:
        nxt = lines[cursor + 1]
        current = lines[cursor]
        if is_alt(nxt):
            break
        if nxt["page"] != current["page"] or nxt["col"] != current["col"]:
            break
        if "Helvetica-Bold" in nxt["font"]:
            break
        if nxt["y0"] < current["y0"] - 4:
            break
        if nxt["y0"] - current["y1"] > 16:
            break
        joiner = separator(current, nxt, 16)
        pieces.append(" " if joiner == "\n\n" else joiner)
        pieces.append(nxt["text"])
        cursor += 1
    value = "".join(pieces).strip()
    return value or "[imagem]"


def answers_from_pdf(pdf_path: Path, version: int) -> str:
    with pymupdf.open(pdf_path) as doc:
        if not 1 <= version <= doc.page_count:
            raise SystemExit(f"Versao {version} fora do gabarito com {doc.page_count} paginas")
        tokens = [
            line.strip()
            for line in doc[version - 1].get_text().splitlines()
            if re.fullmatch(r"[A-E*]", line.strip())
        ]
    if len(tokens) < 60:
        raise SystemExit(f"Gabarito incompleto na versao {version}: {len(tokens)} respostas")
    return "".join(tokens[:60])


def area_for(number: int) -> tuple[str, str | None]:
    if number <= 15:
        return "matematica", None
    if number <= 30:
        return "linguagens", "portugues"
    if number <= 45:
        return "linguagens", "ingles"
    return "humanas", None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--version", type=int, default=1)
    parser.add_argument("--gabarito-pdf", type=Path)
    parser.add_argument("--answers")
    args = parser.parse_args()

    if args.answers:
        answers = args.answers.strip()
    elif args.gabarito_pdf:
        answers = answers_from_pdf(args.gabarito_pdf, args.version)
    else:
        raise SystemExit("Informe --gabarito-pdf ou --answers")
    assert len(answers) == 60, len(answers)

    lines = extract_lines(args.pdf)
    alt_indices = [index for index, line in enumerate(lines) if line["alt"]]
    if len(alt_indices) < 300:
        raise SystemExit(f"Alternativas insuficientes: {len(alt_indices)}")
    alt_indices = alt_indices[:300]

    questions = []
    stem_start = 0
    for question_number in range(1, 61):
        group = alt_indices[(question_number - 1) * 5 : question_number * 5]
        first_alt = group[0]
        stem_lines = lines[stem_start:first_alt]
        while stem_lines and is_alt(stem_lines[0]):
            stem_lines = stem_lines[1:]
        statement = join_lines(stem_lines)
        alternatives = []
        for letter_index, alt_index in enumerate(group):
            stop = group[letter_index + 1] if letter_index + 1 < 5 else len(lines)
            alternatives.append(
                {
                    "letter": chr(ord("A") + letter_index),
                    "text": alternative_text(lines, alt_index, stop),
                }
            )
        area, language = area_for(question_number)
        questions.append(
            {
                "number": question_number,
                "area": area,
                "language": language,
                "phase": "objetiva",
                "questionType": "multipla_escolha",
                "statementMarkdown": statement,
                "alternatives": alternatives,
                "answer": None if answers[question_number - 1] == "*" else answers[question_number - 1],
                "anuladaOficial": answers[question_number - 1] == "*",
                "answerVerified": True,
                "extractionConfidence": 0.7,
                "hasImage": False,
            }
        )
        last_alt = group[-1]
        cursor = last_alt
        while cursor + 1 < len(lines):
            nxt = lines[cursor + 1]
            current = lines[cursor]
            if is_alt(nxt):
                break
            if nxt["page"] != current["page"] or nxt["col"] != current["col"]:
                break
            if "Helvetica-Bold" in nxt["font"]:
                break
            if nxt["y0"] < current["y0"] - 4:
                break
            if nxt["y0"] - current["y1"] > 18:
                break
            cursor += 1
        stem_start = cursor + 1

    for question in questions:
        if len(question["alternatives"]) != 5:
            raise SystemExit(f"Questao {question['number']} com {len(question['alternatives'])} alternativas")
        if not question["statementMarkdown"]:
            raise SystemExit(f"Questao {question['number']} sem enunciado")
        for alternative in question["alternatives"]:
            if not alternative["text"]:
                raise SystemExit(
                    f"Questao {question['number']} alternativa {alternative['letter']} vazia"
                )

    with pymupdf.open(args.pdf) as doc:
        pages = doc.page_count
    import hashlib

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
            "sha256": hashlib.sha256(args.pdf.read_bytes()).hexdigest(),
            "kind": "prova",
            "pages": pages,
        },
        "questions": questions,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"ano={args.year} dia={args.day} questoes={len(questions)} "
        f"gabaritos={sum(1 for q in questions if q['answer'])} "
        f"anuladas={sum(1 for q in questions if q['anuladaOficial'])}"
    )


if __name__ == "__main__":
    main()
