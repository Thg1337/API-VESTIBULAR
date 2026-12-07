"""Extrator FGV para provas antigas sem numeracao e com alternativas mistas.

Aceita dois cadernos por edicao (por exemplo, MAT-HUMANAS e INGLES-LP) e
reconstroi 30 questoes por caderno pela ordem de leitura. As alternativas
podem aparecer como quadrados Wingdings (U+F0A1/U+F0A3) ou como linhas
indentadas em Helvetica, sem letra. O gabarito oficial usa quadrado
preenchido (U+F0A3) nas alternativas com quadrado e retangulos amarelos nas
alternativas em Helvetica.

Nao faz revisao manual: o texto fica como extraido e a revisao permanece
pendente.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

BULLET_START = "\uf0a1"
BULLET_MARKED = "\uf0a3"
BULLET_RE = re.compile(r"^(?:[\uf0a1\uf0a3]\s*|[A-E]\s+)")
ALT_COUNT = 150
QUESTION_COUNT = 30
HELVETICA_X_RANGES = ((50.0, 54.0), (337.0, 341.0))
LETTER_ALT_RE = re.compile(r"^[A-E]\s+")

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


def alt_kind(text: str, font: str, x: float) -> str | None:
    if text.startswith((BULLET_START, BULLET_MARKED)):
        return "sq"
    if font == "Helvetica" and any(lo <= x <= hi for lo, hi in HELVETICA_X_RANGES):
        return "hv"
    if "BoldCond" in font and LETTER_ALT_RE.match(text):
        return "bc"
    return None


def extract_lines(pdf_path: Path) -> list[dict]:
    lines: list[dict] = []
    with pymupdf.open(pdf_path) as doc:
        for pno in range(1, doc.page_count):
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
                    font = spans[0]["font"]
                    kind = alt_kind(text, font, bbox[0])
                    lines.append(
                        {
                            "page": pno + 1,
                            "block": block_index,
                            "line": line_index,
                            "x": bbox[0],
                            "y0": bbox[1],
                            "y1": bbox[3],
                            "col": 0 if bbox[0] < 300 else 1,
                            "font": font,
                            "text": text,
                            "alt": kind is not None,
                            "kind": kind,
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
    text = BULLET_RE.sub("", line["text"]).strip()
    cursor = index
    # Fracoes antigas trazem o numerador em uma linha acima do denominador.
    if text.isdigit() and index + 1 < stop:
        numerator = lines[index + 1]
        if (
            not numerator["alt"]
            and numerator["page"] == line["page"]
            and numerator["col"] == line["col"]
            and numerator["text"].strip().isdigit()
            and numerator["y0"] < line["y0"] - 2
            and abs(numerator["x"] - line["x"]) < 40
        ):
            text = f"{numerator['text'].strip()}/{text}"
            cursor = index + 1
    pieces = [text] if text else []
    while cursor + 1 < stop:
        nxt = lines[cursor + 1]
        current = lines[cursor]
        if nxt["alt"]:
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


def extract_yellow(pdf_path: Path) -> list[tuple[int, float, float, float, float]]:
    """Retorna os retangulos amarelos vetoriais do gabarito."""
    rects: list[tuple[int, float, float, float, float]] = []
    with pymupdf.open(pdf_path) as doc:
        for pno in range(doc.page_count):
            for drawing in doc[pno].get_drawings():
                fill = drawing.get("fill")
                if fill is None or len(fill) < 3:
                    continue
                if not (
                    abs(fill[0] - 1.0) < 0.02
                    and abs(fill[1] - 1.0) < 0.02
                    and abs(fill[2]) < 0.02
                ):
                    continue
                rect = drawing["rect"]
                rects.append((pno + 1, rect.x0, rect.y0, rect.x1, rect.y1))
    return rects


def extract_answers(pdf_path: Path) -> str:
    """Le o gabarito oficial: quadrado preenchido ou retangulo amarelo."""
    lines = extract_lines(pdf_path)
    alt_indices = [index for index, line in enumerate(lines) if line["alt"]]
    if len(alt_indices) != ALT_COUNT:
        raise SystemExit(f"{pdf_path.name}: {len(alt_indices)} alternativas no gabarito")
    yellow = extract_yellow(pdf_path)

    answers: list[str] = []
    for question in range(QUESTION_COUNT):
        group = alt_indices[question * 5 : question * 5 + 5]
        marked = [index for index in group if lines[index]["text"][0] == BULLET_MARKED]
        if len(marked) == 1:
            answers.append(chr(ord("A") + group.index(marked[0])))
            continue
        if len(marked) > 1:
            raise SystemExit(
                f"{pdf_path.name}: questao {question + 1} com {len(marked)} quadrados"
            )

        first = lines[group[0]]
        last = lines[group[-1]]
        page = first["page"]
        column = first["col"]
        after = [
            lines[index]
            for index in alt_indices
            if lines[index]["page"] == page
            and lines[index]["col"] == column
            and lines[index]["y0"] > last["y0"] + 1
        ]
        bottom = min((line["y0"] for line in after), default=790.0)
        votes: Counter[int] = Counter()
        for rect_page, x0, y0, x1, y1 in yellow:
            if rect_page != page:
                continue
            rect_column = 0 if (x0 + x1) / 2 < 300 else 1
            if rect_column != column or y1 <= first["y0"] or y0 >= bottom:
                continue
            best: tuple[float, int] | None = None
            for index, line in enumerate(lines):
                if line["page"] != page or line["col"] != column:
                    continue
                overlap = min(y1, line["y1"]) - max(y0, line["y0"])
                if overlap > 0 and (best is None or overlap > best[0]):
                    best = (overlap, index)
            if best is None:
                continue
            line_y = lines[best[1]]["y0"]
            candidates = [
                index
                for index in group
                if lines[index]["page"] == page
                and lines[index]["col"] == column
                and lines[index]["y0"] <= line_y + 1
            ]
            if candidates:
                votes[candidates[-1]] += 1
        if len(votes) != 1:
            detail = {
                chr(ord("A") + group.index(index)): count
                for index, count in votes.items()
            }
            raise SystemExit(
                f"{pdf_path.name}: questao {question + 1} sem marca unica ({detail})"
            )
        answers.append(chr(ord("A") + group.index(next(iter(votes)))))
    return "".join(answers)


def find_stem_start(lines: list[dict], start: int, stop: int) -> int:
    """Encontra a primeira linha em negrito do enunciado seguinte.

    Nos cadernos antigos, restos de fracoes e numeracao de pagina podem
    aparecer fora de ordem entre o fim das alternativas e o inicio da
    proxima questao. O enunciado sempre comeca em uma linha em negrito.
    """
    for index in range(start, stop):
        line = lines[index]
        if line["alt"]:
            break
        if "Bold" in line["font"]:
            return index
    return start


def extract_booklet(pdf_path: Path, gabarito_path: Path) -> list[dict]:
    answers = extract_answers(gabarito_path)
    lines = extract_lines(pdf_path)
    alt_indices = [index for index, line in enumerate(lines) if line["alt"]]
    if len(alt_indices) != ALT_COUNT:
        raise SystemExit(f"{pdf_path.name}: {len(alt_indices)} alternativas na prova")

    questions: list[dict] = []
    stem_start = 0
    for question_number in range(1, QUESTION_COUNT + 1):
        group = alt_indices[(question_number - 1) * 5 : question_number * 5]
        first_alt = group[0]
        stem_lines = lines[stem_start:first_alt]
        while stem_lines and stem_lines[0]["alt"]:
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
                "bookletNumber": question_number,
                "statementMarkdown": statement,
                "alternatives": alternatives,
                "answer": answers[question_number - 1],
            }
        )
        last_alt = group[-1]
        next_question_start = (
            alt_indices[question_number * 5]
            if question_number * 5 < len(alt_indices)
            else len(lines)
        )
        stem_start = find_stem_start(lines, last_alt + 1, next_question_start)

    for question in questions:
        if len(question["alternatives"]) != 5:
            raise SystemExit(
                f"{pdf_path.name}: questao {question['bookletNumber']} sem 5 alternativas"
            )
        if not question["statementMarkdown"]:
            raise SystemExit(
                f"{pdf_path.name}: questao {question['bookletNumber']} sem enunciado"
            )
        for alternative in question["alternatives"]:
            if not alternative["text"]:
                raise SystemExit(
                    f"{pdf_path.name}: questao {question['bookletNumber']} "
                    f"alternativa {alternative['letter']} vazia"
                )
    return questions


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
    parser.add_argument("--mat", type=Path, required=True)
    parser.add_argument("--mat-gabarito", type=Path, required=True)
    parser.add_argument("--linguas", type=Path, required=True)
    parser.add_argument("--linguas-gabarito", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--zip", type=Path)
    parser.add_argument("--source-sha256")
    args = parser.parse_args()

    mat = extract_booklet(args.mat, args.mat_gabarito)
    linguas = extract_booklet(args.linguas, args.linguas_gabarito)

    if args.zip:
        source_sha256 = hashlib.sha256(args.zip.read_bytes()).hexdigest()
    elif args.source_sha256:
        source_sha256 = args.source_sha256.strip()
    else:
        raise SystemExit("Informe --zip ou --source-sha256")

    mapped: list[tuple[int, dict]] = []
    for question in mat[:15]:
        mapped.append((question["bookletNumber"], question))
    for question in linguas[15:30]:
        mapped.append((question["bookletNumber"], question))
    for question in linguas[:15]:
        mapped.append((question["bookletNumber"] + 30, question))
    for question in mat[15:30]:
        mapped.append((question["bookletNumber"] + 30, question))
    mapped.sort(key=lambda item: item[0])

    questions = []
    for number, source in mapped:
        area, language = area_for(number)
        questions.append(
            {
                "number": number,
                "area": area,
                "language": language,
                "phase": "objetiva",
                "questionType": "multipla_escolha",
                "statementMarkdown": source["statementMarkdown"],
                "alternatives": source["alternatives"],
                "answer": source["answer"],
                "anuladaOficial": False,
                "answerVerified": True,
                "extractionConfidence": 0.7,
                "hasImage": False,
            }
        )

    with pymupdf.open(args.mat) as mat_doc, pymupdf.open(args.linguas) as ling_doc:
        pages = mat_doc.page_count + ling_doc.page_count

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
            "sha256": source_sha256,
            "kind": "prova",
            "pages": pages,
        },
        "questions": questions,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    answers = "".join(question["answer"] for question in questions)
    print(
        f"ano={args.year} dia={args.day} questoes={len(questions)} "
        f"gabaritos={sum(1 for q in questions if q['answer'])} "
        f"anuladas={sum(1 for q in questions if q['anuladaOficial'])}"
    )
    print(f"respostas={answers}")
    print(f"mat_local={''.join(q['answer'] for q in mat)}")
    print(f"linguas_local={''.join(q['answer'] for q in linguas)}")


if __name__ == "__main__":
    main()
