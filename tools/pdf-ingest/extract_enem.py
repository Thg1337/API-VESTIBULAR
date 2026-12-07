"""Extrai questões do ENEM de PDFs oficiais do INEP (versões leitor de tela).

Uso:
  python extract_enem.py --year 2024 --day 1 --pdf prova.pdf --gabarito gabarito.pdf --out saida.json

Não grava no banco e não escreve texto de questão no repositório: a saída é um arquivo
temporário em data/tmp, consumido pelo script de importação em TypeScript.
"""

import argparse
import json
import re
from pathlib import Path

import pdfplumber

LETTERS = "ABCDE"
SECTION_RE = re.compile(r"Questões de 0?1 a 0?5 \(opção (espanhol|inglês|ingles)\)", re.I)
QUESTION_RE = re.compile(r"^QUESTÃO\s+(\d{1,3})\s*$", re.I)
ALT_RE = re.compile(r"^([a-e])[.)]\s+(.+)$", re.I)


def gabarito_map(path: Path) -> tuple[dict[tuple[int, str | None], str], set[int]]:
    with pdfplumber.open(path) as pdf:
        text = "\n".join((page.extract_text() or "") for page in pdf.pages)
    tokens = text.split()
    result: dict[tuple[int, str | None], str] = {}
    anuladas: set[int] = set()
    index = 0
    while index < len(tokens) - 1:
        token = tokens[index].strip(".:")
        if not token.isdigit():
            index += 1
            continue
        number = int(token)
        first = tokens[index + 1].strip(".:").upper()
        if first.startswith("ANULADO"):
            anuladas.add(number)
            index += 2
            continue
        if first not in LETTERS:
            index += 1
            continue
        second = tokens[index + 2].strip(".:").upper() if index + 2 < len(tokens) else ""
        if number <= 5 and second in LETTERS:
            result[(number, "ingles")] = first
            result[(number, "espanhol")] = second
            index += 3
            continue
        result[(number, None)] = first
        index += 2
    return result, anuladas


def area_for(year: int, day: int, number: int) -> str:
    if day == 1:
        return "linguagens" if number <= 45 else "humanas"
    return "natureza" if number <= 135 else "matematica"


def parse_question(block: list[str], number: int, language: str | None, day: int, year: int) -> dict:
    alt_start = next(
        (index for index, line in enumerate(block) if ALT_RE.match(line.strip())),
        len(block),
    )
    statement_lines = [line.strip() for line in block[:alt_start] if line.strip()]
    statement = "\n".join(statement_lines)
    alternatives: list[dict] = []
    current: dict | None = None
    for raw in block[alt_start:]:
        line = raw.strip()
        if not line:
            continue
        match = ALT_RE.match(line)
        if match:
            if current:
                alternatives.append(current)
            current = {"letter": match.group(1).upper(), "text": match.group(2).strip()}
        elif current:
            current["text"] = f"{current['text']} {line}".strip()
    if current:
        alternatives.append(current)

    return {
        "number": number,
        "language": language,
        "area": area_for(year, day, number),
        "statementMarkdown": statement,
        "alternatives": alternatives,
    }


def extract(path: Path, year: int, day: int) -> list[dict]:
    questions: list[dict] = []
    language: str | None = None
    current_number: int | None = None
    block: list[str] = []

    def flush() -> None:
        nonlocal block, current_number
        if current_number is not None and len(block) > 3:
            questions.append(parse_question(block, current_number, language, day, year))
        block = []
        current_number = None

    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            lines = text.splitlines()
            for index, line in enumerate(lines):
                section = SECTION_RE.search(line)
                if section:
                    flush()
                    raw_language = section.group(1).lower()
                    language = "ingles" if raw_language.startswith("ingl") else "espanhol"
                    continue
                match = QUESTION_RE.match(line.strip())
                if match:
                    flush()
                    current_number = int(match.group(1))
                    if current_number > 5:
                        language = None
                    block = lines[index + 1:]
                    break
                if current_number is not None:
                    block.append(line)
    flush()
    return questions


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--gabarito", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    answers, anuladas = gabarito_map(args.gabarito)
    questions = extract(args.pdf, args.year, args.day)
    result = []
    for question in questions:
        answer = answers.get((question["number"], question["language"]))
        if answer is None:
            answer = answers.get((question["number"], None))
        annulled = question["number"] in anuladas
        letters = [alternative["letter"] for alternative in question["alternatives"]]
        valid = (
            len(letters) == 5
            and sorted(letters) == list(LETTERS)
            and (bool(answer) or annulled)
        )
        for alternative in question["alternatives"]:
            alternative["isCorrect"] = (not annulled) and alternative["letter"] == answer
        question["answer"] = answer
        question["annulled"] = annulled
        question["valid"] = valid
        question["extractionConfidence"] = 0.9 if valid else 0.4
        result.append(question)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(
            {
                "year": args.year,
                "day": args.day,
                "sourceUrl": args.pdf.name,
                "gabaritoUrl": args.gabarito.name,
                "questions": result,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(
        f"ano={args.year} dia={args.day} questoes={len(result)} "
        f"validas={sum(1 for item in result if item['valid'])}"
    )


if __name__ == "__main__":
    main()
