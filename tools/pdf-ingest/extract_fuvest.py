"""Extrai uma prova da Fuvest (1ª fase) de PDF oficial, sem escrita no banco."""

import argparse
import hashlib
import json
import re
from pathlib import Path

import pdfplumber

MARKER_RE = re.compile(
    r"\{(\d{1,3})\}|(\d{1,3})\s*\{\s*\}|^(\d{1,2})$|^(\d{1,2})\s+|"
    r"QUEST[ÃA]O\s*(\d{1,3})|^T\.?\s*(\d{1,2})\s*[-–]|^(\d{1,2})\.\s+|"
    r"^[Vv]\.\s*(\d{1,3})\s*[-–.]|"
    r"QUEST[ÕO]ES\s+(\d{1,3})",
    re.MULTILINE | re.IGNORECASE,
)
# Provas antigas numeram "33." e têm muitos números soltos em fórmulas.
# Quando o formato pontuado predomina, os padrões soltos são desligados.
STRICT_MARKER_RE = re.compile(
    r"\{(\d{1,3})\}|(\d{1,3})\s*\{\s*\}|"
    r"QUEST[ÃA]O\s*(\d{1,3})|^T\.?\s*(\d{1,2})\s*[-–]|^(\d{1,2})\.\s+|"
    r"^[Vv]\.\s*(\d{1,3})\s*[-–.]|"
    r"QUEST[ÕO]ES\s+(\d{1,3})",
    re.MULTILINE | re.IGNORECASE,
)
# Aceita "(A)", "a)", "A." e alternativas inline ("... a) ... b) ...").
ALT_RE = re.compile(r"\(([A-E])\)\s*|(?:^|\s)([a-e])[.)]\s+", re.MULTILINE | re.IGNORECASE)
COR_RE = re.compile(r"\b([VKQXZ])\s+(\d{2})-([A-E])\b")
# Fallback para gabaritos antigos em tabelas: "01-A", "1 A", "01. A", "01 1 E".
PAIR_NL = re.compile(r"\b(\d{1,3})\s*[-–.:]?\s*([A-E])\b")


def marker_number(match: re.Match[str]) -> int:
    return int(next(group for group in match.groups() if group))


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


def extract_blocks(
    marker_re: re.Pattern[str], stream: str, columns: list[tuple[int, str]]
) -> list[dict]:
    page_map: dict[int, int] = {}
    for page_number, text in columns:
        for match in marker_re.finditer(text):
            page_map.setdefault(marker_number(match), page_number)

    questions = []
    matches = list(marker_re.finditer(stream))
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
    # Marcadores repetidos (falsos positivos) podem gerar o mesmo número duas vezes.
    # Mantém o bloco com enunciado mais completo e devolve em ordem numérica.
    best: dict[int, dict] = {}
    for question in questions:
        current = best.get(question["number"])
        if current is None or len(question["statementMarkdown"]) > len(current["statementMarkdown"]):
            best[question["number"]] = question
    return sorted(best.values(), key=lambda item: item["number"])


def extract(pdf_path: Path) -> tuple[list[dict], int, dict[str, float | int]]:
    with pdfplumber.open(pdf_path) as pdf:
        page_count = len(pdf.pages)
        columns: list[tuple[int, str]] = []
        for page_index, page in enumerate(pdf.pages):
            for left in (True, False):
                columns.append((page_index + 1, column_lines(page, left)))
    stream = "\n".join(text for _, text in columns)

    tokens = stream.split()
    stats: dict[str, float | int] = {
        "pages": page_count,
        "words": len(tokens),
        "single_char_ratio": (
            sum(1 for token in tokens if len(token) == 1) / len(tokens) if tokens else 1.0
        ),
    }

    # Duas segmentacoes possiveis: marcadores soltos (2010/2019/2024) ou pontuados (1980-1993).
    # A que produzir mais questoes completas vence.
    candidates = [
        extract_blocks(regex, stream, columns) for regex in (MARKER_RE, STRICT_MARKER_RE)
    ]
    questions = max(candidates, key=len)
    return questions, page_count, stats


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
                    # 2010 usa letra + 5 números de grupos (V/K/Q/X/Z); os demais, letra + número.
                    if position + 5 < len(tokens) and all(
                        token.isdigit() for token in tokens[position + 2 : position + 6]
                    ):
                        position += 6
                    else:
                        position += 2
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
    if len(result) < 10:
        fallback = gabarito_pairs(text)
        if len(fallback) > len(result):
            result = fallback
    return result


def gabarito_pairs(text: str) -> dict[int, tuple[str | None, bool]]:
    """Fallback para tabelas antigas: letra mais frequente por número (1..90)."""
    counts: dict[int, dict[str, int]] = {}
    # Apenas número -> letra: em "01 1 E 01 70 B" isso evita ler "E 01" como questão 1.
    for match in PAIR_NL.finditer(text):
        number = int(match.group(1))
        letter = match.group(2).upper()
        if 1 <= number <= 90:
            counts.setdefault(number, {})
            counts[number][letter] = counts[number].get(letter, 0) + 1
    return {
        number: (max(letters, key=lambda letter: letters[letter]), False)
        for number, letters in counts.items()
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--gabarito", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--day", type=int, default=1)
    parser.add_argument("--sha-pdf", type=Path)
    args = parser.parse_args()

    questions, markers, stats = extract(args.pdf)
    # Anos sem gabarito publicado ainda são úteis: ficam sem resposta e marcados para revisão.
    answers = gabarito_v1(args.gabarito) if args.gabarito else {}
    for question in questions:
        answer, anulada = answers.get(question["number"], (None, False))
        question["answer"] = answer
        question["anuladaOficial"] = anulada
        question["answerVerified"] = answer is not None
        if anulada:
            question["extractionConfidence"] = 0.5

    sha_source = args.sha_pdf or args.pdf
    payload = {
        "year": args.year,
        "day": args.day,
        "institution": {"slug": "fuvest", "name": "FUVEST", "sourceSite": "https://www.fuvest.br"},
        "sourceDocument": {
            "url": args.url,
            "sha256": hashlib.sha256(sha_source.read_bytes()).hexdigest(),
            "kind": "prova",
            "pages": markers,
        },
        "questions": questions,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    reason = ""
    if not questions:
        if int(stats["words"]) < int(stats["pages"]) * 20:
            reason = " motivo=pdf_sem_texto_extraivel_ou_escaneado"
        elif float(stats["single_char_ratio"]) > 0.5:
            reason = " motivo=fonte_codificada_sem_mapeamento"
        else:
            reason = " motivo=marcadores_ou_alternativas_nao_reconhecidos"
    print(
        f"ano={args.year} marcadores={markers} questoes={len(questions)} "
        f"com_gabarito={sum(1 for q in questions if q['answer'])}{reason}"
    )


if __name__ == "__main__":
    main()
