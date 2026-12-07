"""Anexa a imagem da questao inteira quando ela contem figura/foto/tirinha.

Le o PDF oficial apenas durante a execucao. As imagens ficam em data/assets
(gitignored) e sao servidas pela rota /assets da API local.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import sqlite3
from pathlib import Path

import pymupdf
from PIL import Image

QUESTION_START = re.compile(r"^(\d{1,2})(?:\s+|$)")
SECTION_AREAS = {
    "Matemática",
    "Língua Portuguesa",
    "Inglês",
    "Ciências Humanas",
}


def first_exam_page(pdf: pymupdf.Document) -> int:
    for index, page in enumerate(pdf):
        for block in page.get_text("dict")["blocks"]:
            if block["type"] != 0:
                continue
            text = " ".join(
                "".join(span["text"] for span in line["spans"]).strip()
                for line in block["lines"]
            ).strip()
            if text in SECTION_AREAS:
                return index
    return 0


def question_marker(page: pymupdf.Page, number: int) -> pymupdf.Rect | None:
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        text = " ".join(
            "".join(span["text"] for span in line["spans"]).strip()
            for line in block["lines"]
        ).strip()
        match = QUESTION_START.match(text)
        if match and int(match.group(1)) == number:
            return pymupdf.Rect(block["bbox"])
    return None


def next_marker_y(page: pymupdf.Page, column_x: float, start_y: float) -> float:
    bottom = 791.0
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        x0, y0 = block["bbox"][0], block["bbox"][1]
        if (x0 < 300) != (column_x < 300):
            continue
        if y0 <= start_y + 12 or y0 >= bottom:
            continue
        text = " ".join(
            "".join(span["text"] for span in line["spans"]).strip()
            for line in block["lines"]
        ).strip()
        match = QUESTION_START.match(text)
        if match and 1 <= int(match.group(1)) <= 60:
            bottom = y0
    return bottom


def content_bottom(page: pymupdf.Page, clip: pymupdf.Rect) -> float:
    bottom = clip.y0
    for block in page.get_text("dict")["blocks"]:
        x0, y0, x1, y1 = block["bbox"]
        if x1 <= clip.x0 or x0 >= clip.x1:
            continue
        if y1 <= clip.y0 or y0 >= clip.y1:
            continue
        bottom = max(bottom, min(y1, clip.y1))
    return bottom


def has_image(page: pymupdf.Page, clip: pymupdf.Rect) -> bool:
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 1:
            continue
        image = pymupdf.Rect(block["bbox"])
        if image.intersects(clip):
            return True
    return False


def crop_asset(
    pdf: pymupdf.Document, start_index: int, number: int, label: str
) -> dict | None:
    for index in range(start_index, pdf.page_count):
        page = pdf[index]
        marker = question_marker(page, number)
        if marker is None:
            continue
        column_x = marker.x0
        limit = next_marker_y(page, column_x, marker.y0)
        clip = pymupdf.Rect(
            8 if column_x < 300 else 300,
            max(0, marker.y0 - 6),
            300 if column_x < 300 else page.rect.width - 8,
            limit,
        )
        clip.y1 = min(limit, content_bottom(page, clip) + 6)
        if clip.height < 40 or not has_image(page, clip):
            return None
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
    return None


def crop_manual(
    pdf: pymupdf.Document, page_number: int, rect: list[float], label: str
) -> dict:
    """Recorta uma area fixa (PDF escaneado, sem camada de texto)."""
    page = pdf[page_number - 1]
    clip = pymupdf.Rect(*rect)
    pixmap = page.get_pixmap(clip=clip, dpi=300)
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


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
    parser.add_argument(
        "--crops",
        type=Path,
        help="JSON com recortes fixos por numero de questao (PDF escaneado)",
    )
    args = parser.parse_args()
    crops = (
        json.loads(args.crops.read_text(encoding="utf-8")) if args.crops else None
    )

    connection = sqlite3.connect(args.db)
    connection.execute("pragma foreign_keys = on")
    rows = connection.execute(
        """
        select q.id, q.number
        from questions q join exams e on e.id = q.exam_id
        where q.source = 'fgv' and e.year = ? and e.day = ?
          and not exists (select 1 from assets a where a.question_id = q.id)
        order by q.number
        """,
        (args.year, args.day),
    ).fetchall()

    attached = 0
    with pymupdf.open(args.pdf) as pdf:
        start_index = first_exam_page(pdf)
        for question_id, number in rows:
            label = f"FGV {args.year}.{args.day}, questao {number} (figura/imagem)"
            if crops is not None:
                spec = crops.get(str(number))
                if spec is None:
                    continue
                asset = crop_manual(
                    pdf,
                    int(spec["page"]),
                    [float(value) for value in spec["rect"]],
                    str(spec.get("alt", label)),
                )
            else:
                asset = crop_asset(pdf, start_index, number, label)
            if asset is None:
                continue
            connection.execute(
                """
                insert or ignore into assets
                  (question_id, url, hash, alt_text, width, height, bytes, original_bytes)
                values (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    question_id,
                    asset["url"],
                    asset["hash"],
                    asset["altText"],
                    asset["width"],
                    asset["height"],
                    asset["bytes"],
                    asset["originalBytes"],
                ),
            )
            connection.execute("update questions set has_image = 1 where id = ?", (question_id,))
            attached += 1
            print(f"  q{number}: {asset['url']} {asset['width']}x{asset['height']}")
    connection.commit()
    connection.close()
    print(f"ano={args.year} dia={args.day} imagens_anexadas={attached}")


if __name__ == "__main__":
    main()
