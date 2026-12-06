"""Extrai uma prova da Fuvest (1ª fase) de PDF oficial, sem escrita no banco."""

import argparse
import hashlib
import json
import re
from pathlib import Path

import pdfplumber

MARKER_RE = re.compile(
    r"\{(\d{1,3})\}|(\d{1,3})\s*\{\s*\}|^(\d{1,2})$|^(\d{1,2})\s+|"
    r"QUEST[ÃA]O\s*(\d{1,3})|^T\.?\s*(\d{1,2})\s*[-–]|^(\d{1,2})\.\s+",
    re.MULTILINE | re.IGNORECASE,
)
ALT_RE = re.compile(r"\(([A-E])\)\s*|^([a-e])[.)]\s+", re.MULTILINE | re.IGNORECASE)
COR_RE = re.compile(r"\b([VKQXZ])\s+(\d{2})-([A-E])\b")


def marker_number(match: re.Match[str]) -> int:
    return int(
        match.group(1)
        or match.group(2)
        or match.group(3)
        or match.group(4)
        or match.group(5)
        or match.group(6)
        or match.group(7)
    )


def alt_letter(match: re.Match[str]) -> str:
    return (match.group(1) or match.group(2) or "").upper()
ANULADA_RE = re.compile(r"^\*|anulad", re.I)
LETTERS = "ABCDE"


def column_lines(page, left: bool) -> str:
    words = []
    for word in page.extract_words():
        text = re.sub(r"\(cid:\d+\)", " ", word["text"])
        text = " ".join(text.split())
        if not text:
            continue
        words.append((word["x0"], word["top"], text))
    selected = [word for word in words if (word[0] < 300) == left]
    selected.sort(key=lambda item: (round(item[1] / 3), item[0]))
    lines = []
    current_top = None
    current = []
    for _x0, top, text in selected:
        if current_top is None or abs(top - current_top) <= 4:
            current.append(text)
            current_top = top if current_top is None else current_top
        else:
            lines.append(" ".join(current))
            current = [text]
            current_top = top
    if current:
        lines.append(" ".join(current))
    return "\n".join(lines)


def extract(pdf_path: Path) -> tuple[list[dict], int]:
    questions = []
    page_map: dict[int, int] = {}
    with pdfplumber.open(pdf_path) as pdf:
        page_count = len(pdf.pages)
        columns = []
        for page_index, page in enumerate(pdf.pages):
            for left in (True, False):
                text = column_lines(page, left)
                for match in MARKER_RE.finditer(text):
                    page_map.setdefault(marker_number(match), page_index + 1)
                columns.append(text)
        stream = "\n".join(columns)

    matches = list(MARKER_RE.finditer(stream))
    for index, match in enumerate(matches):
        number = marker_number(match)
        start = match.end()
        end = matches[index + 1].start() if index + 1 < len(matches) else len(stream)
        block = stream[start:end].split("#####")[0]
        first_alt = ALT_RE.search(block)
        statement = block[: first_alt.start()] if first_alt else block
        statement = " ".join(statement.split())
        alternatives = []
        rest = block[first_alt.start():] if first_alt else ""
        alt_matches = list(ALT_RE.finditer(rest))
        for position, alt_match in enumerate(alt_matches):
            alt_end = (
                alt_matches[position + 1].start()
                if position + 1 < len(alt_matches)
                else len(rest)
            )
            text = " ".join(rest[alt_match.end():alt_end].split())
            alternatives.append({"letter": alt_letter(alt_match), "text": text})
        if len(alternatives) != 5 or not statement:
            continue
        letters = [item["letter"] for item in alternatives]
        if sorted(letters) != list("ABCDE"):
            continue
        questions.append(
            {
                "number": number,
                "page": page_map.get(number),
                "area": "indefinida",
                "phase": "1ª fase",
                "questionType": "multipla_escolha",
                "statementMarkdown": statement,
                "alternatives": alternatives,
                "extractionConfidence": 0.7,
            }
        )
    return questions, page_count


def gabarito_v1(path: Path) -> dict[int, tuple[str | None, bool]]:
    with pdfplumber.open(path) as pdf:
        text = "\n".join((page.extract_text() or "") for page in pdf.pages)
    result: dict[int, tuple[str | None, bool]] = {}
    # Gabarito retificado (ex.: fuvest_2010_..._gab_cor.pdf): "V 01-C V 46-A ...".
    # O PDF processado e sempre o da prova V, entao apenas esse grupo e usado.
    cor = [match for match in COR_RE.finditer(text) if match.group(1).upper() == "V"]
    if cor:
        for match in cor:
            result[int(match.group(2))] = (match.group(3).upper(), False)
        return result
    for line in text.splitlines():
        tokens = line.split()
        if not tokens:
            continue
        # Formato antigo (ex.: 2010): "C 01 01 01 01 01 ..." — letra primeiro, número da prova V depois.
        if tokens[0].upper() in LETTERS and len(tokens) > 1 and tokens[1].isdigit():
            position = 0
            while position < len(tokens) - 1:
                if tokens[position].upper() in LETTERS and tokens[position + 1].isdigit():
                    result[int(tokens[position + 1])] = (tokens[position].upper(), False)
                    position += 6  # letra + 5 números de grupos (V/K/Q/X/Z)
                else:
                    position += 1
            continue
        if len(tokens) < 4:
            continue
        for position in (0, 2):
            number_token = tokens[position]
            answer_token = tokens[position + 1]
            if not number_token.isdigit() or answer_token.upper() not in ("A", "B", "C", "D", "E", "*"):
                continue
            number = int(number_token)
            anulada = answer_token == "*"
            result[number] = (None if anulada else answer_token.upper(), anulada)
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--gabarito", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--day", type=int, default=1)
    args = parser.parse_args()

    questions, markers = extract(args.pdf)
    # Anos sem gabarito publicado ainda são úteis: ficam sem resposta e marcados para revisão.
    answers = gabarito_v1(args.gabarito) if args.gabarito else {}
    for question in questions:
        answer, anulada = answers.get(question["number"], (None, False))
        question["answer"] = answer
        question["anuladaOficial"] = anulada
        question["answerVerified"] = answer is not None
        if anulada:
            question["extractionConfidence"] = 0.5

    payload = {
        "year": args.year,
        "day": args.day,
        "institution": {"slug": "fuvest", "name": "FUVEST", "sourceSite": "https://www.fuvest.br"},
        "sourceDocument": {
            "url": args.url,
            "sha256": hashlib.sha256(args.pdf.read_bytes()).hexdigest(),
            "kind": "prova",
            "pages": markers,
        },
        "questions": questions,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"ano={args.year} marcadores={markers} questoes={len(questions)} "
        f"com_gabarito={sum(1 for q in questions if q['answer'])}"
    )


if __name__ == "__main__":
    main()
