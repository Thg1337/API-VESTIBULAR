"""Recupera questoes UFRN que o extrator generico descartou.

As alternativas puramente visuais viram placeholders `[imagem X]` e a questao
inteira e salva como asset WebP para conferencia. Equacoes e fracoes legiveis
foram transcritas manualmente a partir do PDF oficial.

Uso:
  python recover_ufrn_gaps.py --pdf prova.pdf --gabarito-html dia1.php \
    --out saida.json --year 2012 --day 1 --url URL_DA_PROVA
"""

import argparse
import hashlib
import io
import json
import re
from pathlib import Path

import pymupdf
from PIL import Image

from extract_ufrn import (
    ALT_RE,
    HEADER_RE,
    MARKER_RE,
    area_for,
    clean,
    gabarito_html,
    header_area,
    page_stream,
)

IMAGE_ALTERNATIVES = {letter: f"[imagem {letter}]" for letter in "ABCD"}
CURATED = {
    (2011, 1): {
        4: IMAGE_ALTERNATIVES,
        16: {
            "A": "2O(g) ⇌ O2(g) (hν); O2(g) + O2(g) → 2O3(g); O3(g) + O(g) → 4O(g)",
            "B": "2O(g) ⇌ O2(g) (hν); O2(g) + O(g) → O3(g); O3(g) + O(g) → 4O(g)",
            "C": "O2(g) ⇌ 2O(g) (hν); O2(g) + O(g) → O3(g); O3(g) + O(g) → 4O(g)",
            "D": "O2(g) ⇌ 2O(g) (hν); O(g) + O2(g) → O3(g); O3(g) + O(g) → 2O2(g)",
        },
    },
    (2011, 2): {
        31: {
            "A": "um grupo de rebeldes do sertão nordestino, que reagiam à marginalidade social.",
            "B": "um agrupamento de jagunços aliado à administração municipal, durante o governo Vargas.",
            "C": "um bando urbano politizado, que praticava a justiça com as próprias mãos.",
            "D": "uma facção armada que combatia as oligarquias, reivindicando a reforma agrária.",
        },
    },
    (2012, 1): {
        1: IMAGE_ALTERNATIVES,
        8: IMAGE_ALTERNATIVES,
        20: IMAGE_ALTERNATIVES,
        21: IMAGE_ALTERNATIVES,
    },
    (2013, 1): {
        46: {
            "A": "9/10",
            "B": "14/15",
            "C": "29/30",
            "D": "1",
        },
    },
}


def exact_marker(page: pymupdf.Page, number: int) -> pymupdf.Rect | None:
    for rect in page.search_for(f"Questão {number}"):
        expanded = pymupdf.Rect(rect.x0 - 2, rect.y0 - 2, rect.x1 + 90, rect.y1 + 2)
        snippet = page.get_textbox(expanded)
        if re.search(rf"Questão\s+{number}\b", snippet):
            return rect
    return None


def next_marker_y(page: pymupdf.Page, start_y: float) -> float:
    bottom = page.rect.height - 12
    for other in range(1, 100):
        for rect in page.search_for(f"Questão {other}"):
            if rect.y0 <= start_y + 12 or rect.y0 >= bottom:
                continue
            expanded = pymupdf.Rect(rect.x0 - 2, rect.y0 - 2, rect.x1 + 90, rect.y1 + 2)
            snippet = page.get_textbox(expanded)
            if re.search(rf"Questão\s+{other}\b", snippet):
                bottom = rect.y0
    return bottom


def crop_asset(pdf: pymupdf.Document, number: int, label: str) -> dict:
    for page in pdf:
        marker = exact_marker(page, number)
        if marker is None:
            continue
        clip = pymupdf.Rect(
            8,
            max(0, marker.y0 - 8),
            page.rect.width - 8,
            next_marker_y(page, marker.y0) - 6,
        )
        pixmap = page.get_pixmap(clip=clip, dpi=200)
        png = pixmap.tobytes("png")
        image = Image.open(io.BytesIO(png)).convert("RGB")
        buffer = io.BytesIO()
        image.save(buffer, "WEBP", quality=84, method=6)
        webp = buffer.getvalue()
        digest = hashlib.sha256(webp).hexdigest()
        target = Path("data/assets") / digest[:2] / f"{digest[2:]}.webp"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(webp)
        return {
            "url": f"/assets/{digest[:2]}/{digest[2:]}.webp",
            "hash": digest,
            "altText": label,
            "width": pixmap.width,
            "height": pixmap.height,
            "bytes": len(webp),
            "originalBytes": len(png),
        }
    raise SystemExit(f"Questao {number}: pagina nao encontrada para recorte.")


def statement_for(stream: str, number: int) -> str:
    markers = list(MARKER_RE.finditer(stream))
    for index, marker in enumerate(markers):
        if int(marker.group(1)) != number:
            continue
        end = markers[index + 1].start() if index + 1 < len(markers) else len(stream)
        block = stream[marker.end() : end]
        first_alt = ALT_RE.search(block)
        statement = clean(block[: first_alt.start()] if first_alt else block)
        if len(statement.split()) >= 2:
            return statement
    raise SystemExit(f"Questao {number}: enunciado nao encontrado.")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--gabarito-html", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--url", required=True)
    args = parser.parse_args()

    curated = CURATED.get((args.year, args.day))
    if not curated:
        raise SystemExit(f"Sem correcoes curadas para {args.year} dia {args.day}.")

    with pymupdf.open(args.pdf) as pdf:
        stream = "\n".join(page_stream(page) for page in pdf)
        headers = [
            (match.start(), header_area(match.group(1))) for match in HEADER_RE.finditer(stream)
        ]

        def area_at(position: int, number: int) -> str:
            area = "indefinida"
            for header_position, header_label in headers:
                if header_position >= position:
                    break
                area = header_label
            return area if area != "indefinida" else area_for(number)

        markers = list(MARKER_RE.finditer(stream))
        answers = gabarito_html(args.gabarito_html)
        questions = []
        for number, alternatives in sorted(curated.items()):
            marker = next(
                (item for item in markers if int(item.group(1)) == number),
                None,
            )
            if marker is None:
                raise SystemExit(f"Questao {number}: marcador nao encontrado no PDF.")
            statement = statement_for(stream, number)
            answer = answers.get(number)
            asset = crop_asset(
                pdf,
                number,
                f"UFRN {args.year} dia {args.day}, questao {number} (enunciado e alternativas)",
            )
            questions.append(
                {
                    "number": number,
                    "area": area_at(marker.start(), number),
                    "phase": "1ª fase",
                    "questionType": "multipla_escolha",
                    "statementMarkdown": statement,
                    "alternatives": [
                        {"letter": letter, "text": alternatives[letter]}
                        for letter in "ABCD"
                    ],
                    "answer": answer,
                    "anuladaOficial": False,
                    "answerVerified": answer is not None,
                    "extractionConfidence": 0.9,
                    "hasImage": True,
                    "assets": [asset],
                }
            )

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
                "pages": len(pdf),
            },
            "questions": questions,
        }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"ano={args.year} dia={args.day} recuperadas={len(questions)} "
        f"com_gabarito={sum(1 for q in questions if q['answer'])}"
    )
    for question in questions:
        print(
            f"  q{question['number']}: area={question['area']} "
            f"gabarito={question['answer']} asset={question['assets'][0]['url']}"
        )


if __name__ == "__main__":
    main()
