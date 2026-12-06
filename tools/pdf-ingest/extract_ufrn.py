"""Extrai uma prova do vestibular UFRN (COMPERVE) e o gabarito em HTML.

Uso:
  python extract_ufrn.py --pdf prova.pdf --gabarito-html dia2.php \
    --out saida.json --year 2013 --day 2 --url URL_DA_PROVA
"""

import argparse
import hashlib
import html as html_lib
import json
import re
from pathlib import Path

import pymupdf

MARKER_RE = re.compile(r"(?:^|\n)\s*Quest[ãa]o\s*:?\s*(\d{1,3})\s*", re.MULTILINE)
QUESTION_START_RE = re.compile(r"^Quest[ãa]o\s*:?\s*\d{1,3}\b", re.MULTILINE)
ALT_RE = re.compile(r"(?:^|\s)([A-D])\)\s+", re.MULTILINE)
FOOTER_RE = re.compile(
    r"^\s*\d{0,2}\s*UFRN\s*[\uf000-\uf8ff»>]*\s*Vestibular\s*\d{4}"
    r"(?:\s+\d{1,2})?\s*$",
    re.MULTILINE,
)
FOOTER_INLINE_RE = re.compile(
    r"(?:^|(?<=\s))\d{0,2}\s*UFRN\s*[\uf000-\uf8ff»>]*\s*Vestibular\s*\d{4}"
    r"(?:\s+\d{1,2})?(?=\s|$)",
    re.IGNORECASE,
)
SECTION_RE = re.compile(
    r"^\s*(Linguagens, Códigos e suas Tecnologias|Ciências Humanas e suas Tecnologias|"
    r"Ciências da Natureza, Matemática e suas Tecnologias)\s*\d*\s*(a\s*\d+)?\s*$",
    re.MULTILINE,
)
HEADER_RE = re.compile(
    r"^(Linguagens, Códigos e suas Tecnologias|Ciências Humanas e suas Tecnologias|"
    r"Ciências da Natureza e Matemática e suas Tecnologias|"
    r"Ciências da Natureza, Matemática e suas Tecnologias|Matemática(?: e suas Tecnologias)?)",
    re.MULTILINE,
)
PASSAGE_RE = re.compile(
    r"(?:^|\n)\s*(?:Leia o texto|O texto abaixo|O enunciado abaixo|O poema abaixo|"
    r"O fragmento abaixo|O trecho abaixo|O excerto abaixo|Os textos\s+\d|"
    r"As questões\s+\d|A questão\s+\d|Para responder|Texto\s+\d|TEXTO\s+\d|"
    r"FÓRMULAS E TABELA|TABELA PERIÓDICA|Disponível em)",
    re.MULTILINE | re.IGNORECASE,
)
PASSAGE_START_RE = re.compile(
    r"^\s*(?:Leia o texto|O texto abaixo|O enunciado abaixo|O poema abaixo|"
    r"O fragmento abaixo|O trecho abaixo|O excerto abaixo|Os textos\s+\d|"
    r"As questões\s+\d|A questão\s+\d|Para responder|Texto\s+\d|TEXTO\s+\d|"
    r"FÓRMULAS E TABELA|TABELA PERIÓDICA|Disponível em)",
    re.IGNORECASE,
)
CITATION_RE = re.compile(
    r"Dispon[íi]vel em:?\s*.*?Acesso em:?\s*\d{1,2}(?:\s+de)?\s+\w+\.?\s*\d{4}\.?",
    re.IGNORECASE | re.DOTALL,
)


def header_area(label: str) -> str:
    if label.startswith("Linguagens"):
        return "linguagens"
    if label.startswith("Ciências Humanas"):
        return "humanas"
    if label.startswith("Ciências da Natureza"):
        return "natureza"
    if label.startswith("Matemática"):
        return "matematica"
    return "indefinida"


def clean(text: str) -> str:
    text = FOOTER_RE.sub("", text)
    text = FOOTER_INLINE_RE.sub(" ", text)
    text = CITATION_RE.sub(" ", text)
    text = re.sub(r"[\uf000-\uf8ff]", " ", text)
    text = SECTION_RE.sub("", text)
    return " ".join(text.split())


def area_for(number: int) -> str:
    # Fallback quando o PDF nao traz cabecalhos de secao.
    if 1 <= number <= 20:
        return "linguagens"
    if 21 <= number <= 44:
        return "humanas"
    return "indefinida"


def gabarito_html(path: Path) -> dict[int, str]:
    raw = path.read_text(encoding="utf-8", errors="replace")
    text = html_lib.unescape(re.sub(r"<[^>]+>", " ", raw))
    start = text.find("Alternativas")
    end = text.find("Natal,", start if start >= 0 else 0)
    if start < 0:
        return {}
    segment = text[start : end if end > start else len(text)]
    answers: dict[int, str] = {}
    for match in re.finditer(r"\b(\d{1,3})\s+([A-D])\b", segment):
        answers[int(match.group(1))] = match.group(2)
    return answers


def page_stream(page: pymupdf.Page) -> str:
    """Reconstroi a leitura respeitando faixas de duas colunas e largura total."""
    blocks = [block for block in page.get_text("blocks") if block[4].strip()]
    width = page.rect.width
    parts: list[str] = []
    buffer: list[tuple] = []

    def flush() -> None:
        left = sorted(
            [block for block in buffer if block[0] < width / 2],
            key=lambda block: (block[1], block[0]),
        )
        right = sorted(
            [block for block in buffer if block[0] >= width / 2],
            key=lambda block: (block[1], block[0]),
        )
        for block in left + right:
            parts.append(block[4].strip())
        buffer.clear()

    for block in sorted(blocks, key=lambda item: (item[1], item[0])):
        text = re.sub(r"\s+(Quest[ãa]o\s+\d{1,3})\b", r"\n\1", block[4].strip())
        # Blocos que so restou o glifo de imagem nao entram no texto.
        if re.fullmatch(r"[hH]\.\s*[\uf000-\uf8ff]?", text):
            continue
        if (block[2] - block[0]) > 0.5 * width:
            marker_block = None
            if buffer and QUESTION_START_RE.match(buffer[-1][4].strip()):
                marker_block = buffer.pop()
            flush()
            if marker_block is not None:
                parts.append(
                    re.sub(
                        r"\s+(Quest[ãa]o\s+\d{1,3})\b",
                        r"\n\1",
                        marker_block[4].strip(),
                    )
                )
            parts.append(text)
        else:
            buffer.append((block[0], block[1], block[2], block[3], text))
    flush()
    return "\n\n".join(parts)


def extract(pdf_path: Path) -> tuple[list[dict], int]:
    with pymupdf.open(pdf_path) as pdf:
        pages = [page_stream(page) for page in pdf]
        page_count = len(pdf)
    stream = "\n".join(pages)
    markers = list(MARKER_RE.finditer(stream))
    headers = [(match.start(), header_area(match.group(1))) for match in HEADER_RE.finditer(stream)]

    def area_at(position: int, number: int) -> str:
        area = "indefinida"
        for header_position, header_label in headers:
            if header_position >= position:
                break
            area = header_label
        return area if area != "indefinida" else area_for(number)

    questions = []
    for index, marker in enumerate(markers):
        number = int(marker.group(1))
        end = markers[index + 1].start() if index + 1 < len(markers) else len(stream)
        block = stream[marker.end() : end]
        first_alt = ALT_RE.search(block)
        # Um rotulo de alternativa perdido antes de um texto de apoio nao e alternativa.
        while first_alt is not None and PASSAGE_START_RE.match(block[first_alt.end() :]):
            block = block[first_alt.end() :]
            first_alt = ALT_RE.search(block)
        if first_alt is None:
            continue
        statement = clean(block[: first_alt.start()])
        if len(statement) < 8 or len(statement.split()) < 2:
            continue
        rest = block[first_alt.start() :]
        alt_matches = list(ALT_RE.finditer(rest))
        selected = []
        seen: set[str] = set()
        for alt_match in alt_matches:
            letter = alt_match.group(1)
            if letter in seen:
                continue
            seen.add(letter)
            selected.append(alt_match)
            if len(seen) == 4:
                break
        if len(selected) != 4:
            continue
        alternatives = []
        for position, alt_match in enumerate(selected):
            if position + 1 < len(selected):
                alt_end = selected[position + 1].start()
            else:
                tail = rest[alt_match.end() :]
                passage = PASSAGE_RE.search(tail)
                alt_end = alt_match.end() + passage.start() if passage else len(rest)
            text = clean(rest[alt_match.end() : alt_end])
            alternatives.append({"letter": alt_match.group(1), "text": text})
        letters = [item["letter"] for item in alternatives]
        if len(alternatives) != 4 or sorted(letters) != list("ABCD") or not statement:
            continue
        # Alternativas que sao apenas imagem nao viram texto vazio no banco.
        if any(not item["text"] for item in alternatives):
            continue
        alternatives.sort(key=lambda item: item["letter"])
        questions.append(
            {
                "number": number,
                "area": area_at(marker.start(), number),
                "phase": "1ª fase",
                "questionType": "multipla_escolha",
                "statementMarkdown": statement,
                "alternatives": alternatives,
                "extractionConfidence": 0.75,
            }
        )
    best: dict[int, dict] = {}
    for question in questions:
        current = best.get(question["number"])
        if current is None or len(question["statementMarkdown"]) > len(
            current["statementMarkdown"]
        ):
            best[question["number"]] = question
    return sorted(best.values(), key=lambda item: item["number"]), page_count


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--gabarito-html", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, default=1)
    parser.add_argument("--url", required=True)
    args = parser.parse_args()

    questions, pages = extract(args.pdf)
    answers = gabarito_html(args.gabarito_html) if args.gabarito_html else {}
    for question in questions:
        answer = answers.get(question["number"])
        question["answer"] = answer
        question["anuladaOficial"] = False
        question["answerVerified"] = answer is not None

    payload = {
        "year": args.year,
        "day": args.day,
        "institution": {
            "slug": "ufrn",
            "name": "UFRN",
            "sourceSite": "https://www.comperve.ufrn.br",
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
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"ano={args.year} dia={args.day} questoes={len(questions)} "
        f"com_gabarito={sum(1 for q in questions if q['answer'])}"
    )


if __name__ == "__main__":
    main()
