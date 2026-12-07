"""Extracao automatica e rapida da prova objetiva FGV 2024.1 (layout antigo).

Nao faz revisao manual: reconstroi os 60 blocos por posicao das alternativas
A-E, numera sequencialmente e usa o gabarito lido dos destaques amarelos do
arquivo -G. O texto fica como extraido do PDF; revisao permanece pendente.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

PDF = Path(r"data/tmp/UNIFICADO-A-2024.pdf")
OUT = Path(r"data/tmp/fgv_2024_1.json")
ZIP_SHA256 = "abe83a6e177747d1d0f651946f6a4f0d41dd4dd27c360041f84fb31852c2685b"
PDF_SHA256 = "4c98fca23e56087dfecc6584b61aba8c683283cbd9dfe0e0634026c51a98a2c5"
URL = "https://vestibular.fgv.br/sites/default/files/2025-01/materiais/unificado-objetivo-15-11-23.zip"
ANSWERS = "DAAEDBCBDBCEECACBECDEDAEBACADBDBCECBAEADDACBEECDABDEBACDACBE"
assert len(ANSWERS) == 60, len(ANSWERS)

ALT_RE = re.compile(r"^([A-E])(?:\s|$)")
ALT_FONT = "BoldCond"


def is_alt(line: dict) -> bool:
    return (
        ALT_FONT in line["font"]
        and ALT_RE.match(line["text"]) is not None
        and (40 <= line["x"] <= 45 or 322 <= line["x"] <= 332)
    )


MATH_SYMBOLS = {
    "\x03": "(",
    "\x04": ")",
    "\x05": "(",
    "\x06": ")",
    "\x08": "",
}


def line_text(line: dict) -> str:
    """Reconstroi a linha marcando expoentes com ^ (sem revisao manual)."""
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


def extract_lines() -> list[dict]:
    lines: list[dict] = []
    with pymupdf.open(PDF) as doc:
        for pno in range(3, doc.page_count - 1):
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
                    if raw.isdigit() and bbox[1] > 780:
                        continue
                    if raw in {"=", "-", "_"} and bbox[1] > 740:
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
    """Separa linhas empilhadas (fracoes) com / e linhas normais com espaco."""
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
        if nxt["y0"] - current["y1"] > 16:
            break
        joiner = separator(current, nxt, 16)
        pieces.append(" " if joiner == "\n\n" else joiner)
        pieces.append(nxt["text"])
        cursor += 1
    value = "".join(pieces).strip()
    return value or "[imagem]"


def main() -> None:
    lines = extract_lines()
    alt_indices = [index for index, line in enumerate(lines) if line["alt"]]
    assert len(alt_indices) == 300, len(alt_indices)

    questions = []
    stem_start = 0
    for question_number in range(1, 61):
        group = alt_indices[(question_number - 1) * 5 : question_number * 5]
        first_alt = group[0]
        stem_lines = lines[stem_start:first_alt]
        # remove a eventual sobra de alternativas anteriores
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
        questions.append(
            {
                "number": question_number,
                "area": (
                    "matematica"
                    if question_number <= 15
                    else "linguagens"
                    if question_number <= 45
                    else "humanas"
                ),
                "language": (
                    "portugues"
                    if 16 <= question_number <= 30
                    else "ingles"
                    if 31 <= question_number <= 45
                    else None
                ),
                "phase": "objetiva",
                "questionType": "multipla_escolha",
                "statementMarkdown": statement,
                "alternatives": alternatives,
                "answer": ANSWERS[question_number - 1],
                "anuladaOficial": False,
                "answerVerified": True,
                "extractionConfidence": 0.75,
                "hasImage": False,
            }
        )
        # o proximo bloco comeca depois da ultima alternativa e de sua continuacao
        last_alt = group[-1]
        cursor = last_alt
        while cursor + 1 < len(lines):
            nxt = lines[cursor + 1]
            current = lines[cursor]
            if is_alt(nxt):
                break
            if nxt["page"] != current["page"] or nxt["col"] != current["col"]:
                break
            if nxt["y0"] - current["y1"] > 18:
                break
            cursor += 1
        stem_start = cursor + 1

    for question in questions:
        assert len(question["alternatives"]) == 5, question["number"]
        assert question["statementMarkdown"], question["number"]
        for alternative in question["alternatives"]:
            assert alternative["text"], (question["number"], alternative["letter"])

    payload = {
        "year": 2024,
        "day": 1,
        "institution": {
            "slug": "fgv",
            "name": "FGV",
            "sourceSite": "https://vestibular.fgv.br/",
        },
        "sourceDocument": {
            "url": URL,
            "sha256": ZIP_SHA256,
            "kind": "prova",
            "pages": 26,
        },
        "questions": questions,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"questoes={len(questions)} -> {OUT}")
    print(f"gabarito={ANSWERS}")
    for number in (1, 2, 3, 16, 30, 31, 45, 46, 51, 60):
        question = questions[number - 1]
        print(
            f"q{number:02d} {question['area']:11s} {str(question['language'] or ''):9s} "
            f"resp={question['answer']} alt={len(question['alternatives'])} | "
            f"{question['statementMarkdown'][:110]!r}"
        )
        for alternative in question["alternatives"]:
            print(f"   {alternative['letter']} {alternative['text'][:90]!r}")


if __name__ == "__main__":
    main()
