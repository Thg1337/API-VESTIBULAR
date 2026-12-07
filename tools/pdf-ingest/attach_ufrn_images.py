"""Anexa a imagem da questao inteira quando o enunciado remete a figura/mapa/etc.

Usa o PDF oficial apenas durante a execucao. As imagens ficam em data/assets
(gitignored) e sao servidas pela rota /assets da API local.
"""

import argparse
import hashlib
import io
import re
import sqlite3
from pathlib import Path

import pymupdf
from PIL import Image

VISUAL_RE = re.compile(
    r"\b(Figura|Figuras|gr[áa]fico|gr[áa]ficos|tabela|tabelas|mapa|mapas|"
    r"charge|cartum|esquema|esquemas|foto|fotografia|ilustra[çc][ãa]o|"
    r"tirinha|quadrinhos|infogr[áa]fico|climograma|climogramas|cladograma|"
    r"pir[áâa]mide|pir[áâa]mides)\b"
    r"|\bimagem\s+(?:ao lado|abaixo|acima|a seguir)\b"
    r"|\bimagens\s+(?:ao lado|abaixo|acima|a seguir)\b",
    re.IGNORECASE,
)


def exact_marker(page: pymupdf.Page, number: int) -> pymupdf.Rect | None:
    for rect in page.search_for(f"Questão {number}"):
        expanded = pymupdf.Rect(rect.x0 - 2, rect.y0 - 2, rect.x1 + 90, rect.y1 + 2)
        if re.search(rf"Questão\s+{number}\b", page.get_textbox(expanded)):
            return rect
    return None


def next_marker_y(page: pymupdf.Page, start_y: float) -> float:
    bottom = page.rect.height - 12
    for other in range(1, 100):
        for rect in page.search_for(f"Questão {other}"):
            if rect.y0 <= start_y + 12 or rect.y0 >= bottom:
                continue
            expanded = pymupdf.Rect(rect.x0 - 2, rect.y0 - 2, rect.x1 + 90, rect.y1 + 2)
            if re.search(rf"Questão\s+{other}\b", page.get_textbox(expanded)):
                bottom = rect.y0
    return bottom


def crop_asset(pdf: pymupdf.Document, number: int, label: str) -> dict | None:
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
    return None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, required=True)
    parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
    args = parser.parse_args()

    connection = sqlite3.connect(args.db)
    connection.execute("pragma foreign_keys = on")
    rows = connection.execute(
        """
        select q.id, q.number, q.statement_text, q.has_image,
               exists(select 1 from assets a where a.question_id = q.id) as has_asset
        from questions q join exams e on e.id = q.exam_id
        where q.source = 'ufrn' and e.year = ? and e.day = ?
        order by q.number
        """,
        (args.year, args.day),
    ).fetchall()

    targets = [
        (question_id, number, statement)
        for question_id, number, statement, has_image, has_asset in rows
        if not has_image and not has_asset and VISUAL_RE.search(statement)
    ]
    if not targets:
        connection.close()
        print(f"ano={args.year} dia={args.day} sem questoes visuais pendentes")
        return

    with pymupdf.open(args.pdf) as pdf:
        for question_id, number, statement in targets:
            asset = crop_asset(
                pdf,
                number,
                f"UFRN {args.year} dia {args.day}, questao {number} (figura/imagem)",
            )
            if asset is None:
                print(f"  q{number}: pagina nao encontrada, ignorada")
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
            print(f"  q{number}: {asset['url']} {asset['width']}x{asset['height']}")
    connection.commit()
    connection.close()
    print(f"ano={args.year} dia={args.day} imagens_anexadas={len(targets)}")


if __name__ == "__main__":
    main()
