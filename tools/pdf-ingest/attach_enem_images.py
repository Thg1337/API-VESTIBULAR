"""Anexa as figuras dos cadernos regulares do ENEM (2024-2026).

O importador textual do INEP usa os PDFs NVDA, que não trazem as figuras.
Este script lê os cadernos regulares PV_impresso, recorta as imagens/tabelas/
gráficos de cada questão e grava WebP em data/assets, preservando a letra
quando a figura pertence a uma alternativa visual.

Uso típico (dentro de tools/pdf-ingest):
  .venv/Scripts/python.exe attach_enem_images.py \
    --pdf ../../data/tmp/2024_D1_CD9.pdf --year 2024 --day 1

O script é idempotente: remove apenas assets gerados por ele (alt_text com
prefixo "ENEM <ano> dia <dia>") e recria a partir do PDF.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import sqlite3
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path

import pymupdf
from PIL import Image

DEFAULT_DB = Path("data/enem.db")
DEFAULT_ASSETS = Path("data/assets")
DESCRIPTION_RE = re.compile(
    r"descri[cç][aã]o\s+(?:da|do|de)\s+[^:]+:\s*(.+?)(?:\(fim da descri[cç][aã]o\)|$)",
    re.IGNORECASE | re.DOTALL,
)


@dataclass
class Anchor:
    number: int
    page: int
    x: float
    y: float
    column: int
    occurrence: int = 0


def plain(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def compact(text: str) -> str:
    return re.sub(r"\s+", "", plain(text)).upper()


def union_rect(left: pymupdf.Rect, right: pymupdf.Rect) -> pymupdf.Rect:
    return pymupdf.Rect(
        min(left.x0, right.x0),
        min(left.y0, right.y0),
        max(left.x1, right.x1),
        max(left.y1, right.y1),
    )


def page_anchors(page: pymupdf.Page) -> list[tuple[int, float, float]]:
    """Localiza "QUESTÃO NN" por linha, inclusive marcadores espaçados."""
    found: dict[int, tuple[float, float]] = {}
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        for line in block["lines"]:
            text = "".join(span["text"] for span in line["spans"])
            match = re.match(r"^QUESTAO(\d{1,3})", compact(text))
            if not match:
                continue
            number = int(match.group(1))
            if 1 <= number <= 180 and number not in found:
                x0, y0, _x1, _y1 = line["bbox"]
                found[number] = (x0, y0)
    return [(number, x, y) for number, (x, y) in found.items()]


def is_essay_page(page: pymupdf.Page) -> bool:
    """Detecta as páginas de redação/folha oficial que vêm depois das questões."""
    text = compact(page.get_text())
    return any(
        marker in text
        for marker in (
            "INSTRUCOESPARAAREDACAO",
            "PROPOSTADEREDACAO",
            "TRANSCREVAASUAREDACAO",
        )
    )


def visual_clusters(page: pymupdf.Page) -> list[dict]:
    """Agrupa imagens raster e traços vetoriais que formam figuras/tabelas."""
    clusters: list[dict] = []
    page_area = page.rect.width * page.rect.height

    for info in page.get_image_info(xrefs=True):
        rect = pymupdf.Rect(info["bbox"])
        if rect.width < 4 or rect.height < 4:
            continue
        if rect.width * rect.height < 120:
            continue
        if rect.width * rect.height > page_area * 0.72:
            continue
        if rect.x1 < 20 or rect.x0 > page.rect.width - 20:
            continue
        if rect.y1 < 120 or rect.y0 > page.rect.height - 40:
            continue
        if rect.width < 40 and rect.height > page.rect.height * 0.5:
            continue
        # Faixa colorida do cabeçalho "QUESTÃO NN" (imagem larga e fina).
        if rect.height < 25 and rect.width > 100:
            continue
        clusters.append(
            {
                "rect": rect,
                "kind": "image",
                "items": 1,
                "strokes": 0,
                "fills": 0,
                "stroke_rect": None,
                "fill_rect": None,
            }
        )

    drawing_rects: list[tuple[pymupdf.Rect, int, int]] = []
    for drawing in page.get_drawings():
        rect = pymupdf.Rect(drawing["rect"])
        if rect.width < 1.5 and rect.height < 1.5:
            continue
        if rect.x1 < 20 or rect.x0 > page.rect.width - 20:
            continue
        if rect.y1 < 120 or rect.y0 > page.rect.height - 55:
            continue
        if rect.width * rect.height > page_area * 0.72:
            continue
        if rect.width < 2 and rect.height > 300:
            continue
        if rect.height < 2 and rect.width > 300:
            continue
        drawing_rects.append(
            (
                rect,
                1 if drawing.get("color") is not None else 0,
                1 if drawing.get("fill") is not None else 0,
            )
        )

    # Regras de tabela têm altura/largura zero; o hit box evita falsos negativos.
    for rect, stroke, fill in sorted(
        drawing_rects, key=lambda item: (item[0].y0, item[0].x0)
    ):
        hit = pymupdf.Rect(
            rect.x0,
            rect.y0,
            max(rect.x1, rect.x0 + 0.5),
            max(rect.y1, rect.y0 + 0.5),
        )
        target = None
        for cluster in clusters:
            if cluster["kind"] != "drawing":
                continue
            if hit.intersects(cluster["hit"] + (-3, -3, 3, 3)):
                target = cluster
                break
        if target is None:
            clusters.append(
                {
                    "rect": pymupdf.Rect(hit),
                    "hit": hit,
                    "kind": "drawing",
                    "items": 1,
                    "strokes": stroke,
                    "fills": fill,
                    "stroke_rect": hit if stroke else None,
                    "fill_rect": hit if fill else None,
                }
            )
        else:
            target["rect"] = union_rect(target["rect"], hit)
            target["hit"] = union_rect(target["hit"], hit)
            target["items"] += 1
            target["strokes"] += stroke
            target["fills"] += fill
            if stroke:
                target["stroke_rect"] = (
                    union_rect(target["stroke_rect"], hit)
                    if target["stroke_rect"] is not None
                    else hit
                )
            if fill:
                target["fill_rect"] = (
                    union_rect(target["fill_rect"], hit)
                    if target["fill_rect"] is not None
                    else hit
                )

    result: list[dict] = []
    for cluster in clusters:
        if cluster["kind"] == "drawing":
            stroke_rect = cluster["stroke_rect"]
            fill_rect = cluster["fill_rect"]
            if stroke_rect is not None and stroke_rect.height >= 12:
                cluster["rect"] = stroke_rect
            elif fill_rect is not None:
                cluster["rect"] = fill_rect
            if cluster["strokes"] < 2 and cluster["fills"] < 4:
                continue
        rect = cluster["rect"]
        if cluster["kind"] == "image":
            if rect.width < 4 or rect.height < 4:
                continue
        elif rect.width < 25 or rect.height < 12:
            continue
        # Linha decorativa do cabeçalho "QUESTÃO NN".
        if rect.y0 < 65 and rect.height < 35:
            continue
        # As caixas cinzas "Descrição da figura..." são texto acessível, não
        # figuras: já estão em statement_text e não devem virar asset.
        if cluster["kind"] == "drawing":
            raw_text = page.get_textbox(rect)
            text = compact(raw_text)
            if text.startswith("DESCRICAO"):
                continue
            # Caixas de texto com régua (ex.: "Traduzindo o juridiquês") não
            # são figuras; tabelas reais têm muito mais traços.
            if (
                len(raw_text.strip()) > 400
                and cluster["strokes"] <= 4
                and cluster["fills"] == 0
            ):
                continue
        result.append(cluster)
    return result


def alternative_rows(
    page: pymupdf.Page,
    region_top: float,
    region_bottom: float,
) -> list[dict]:
    """Encontra as linhas A-E de alternativas dentro da região da questão.

    A busca cobre as duas colunas do caderno; a coluna correta é escolhida
    depois, em letter_for_rect, para não misturar alternativas de questões
    vizinhas.
    """
    labels: list[tuple[str, float, float, float]] = []
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        for line in block["lines"]:
            if not line["spans"]:
                continue
            first = line["spans"][0]
            text = first["text"].strip()
            match = re.match(r"^([A-E])(?:\s|$)", text)
            if not match or "Bundesbahn" not in first["font"]:
                continue
            x0, y0, _x1, y1 = line["bbox"]
            if not (region_top - 8 <= y0 <= region_bottom + 8):
                continue
            if x0 < 20 or x0 > page.rect.width - 20:
                continue
            labels.append((match.group(1), x0, y0, y1))

    # Rótulos internos de figuras (barras "A", "B", eixos etc.) usam a mesma
    # fonte; alternativas ficam na margem da coluna ou em sequências A-E.
    def label_group_size(item: tuple[str, float, float, float]) -> int:
        return sum(1 for other in labels if abs(other[1] - item[1]) <= 14)

    midpoint = page.rect.width / 2
    labels = [
        item
        for item in labels
        if label_group_size(item) >= 2
        or item[1] <= 70
        or midpoint - 20 <= item[1] <= midpoint + 70
    ]

    rows: list[dict] = []
    for letter, x0, y0, y1 in sorted(labels, key=lambda item: (item[2], item[1])):
        for row in rows:
            if abs(row["y0"] - y0) <= 7:
                row["letters"].append((letter, x0))
                row["y0"] = min(row["y0"], y0)
                row["y1"] = max(row["y1"], y1)
                break
        else:
            rows.append({"y0": y0, "y1": y1, "letters": [(letter, x0)]})
    return rows


def letter_for_rect(
    rows: list[dict], rect: pymupdf.Rect, page_width: float
) -> str | None:
    if not rows:
        return None
    center_x = (rect.x0 + rect.x1) / 2
    left_column = center_x < page_width / 2
    candidates = []
    for row in rows:
        letters = [
            item for item in row["letters"] if (item[1] < page_width / 2) == left_column
        ]
        if letters:
            candidates.append({"y0": row["y0"], "y1": row["y1"], "letters": letters})
    if not candidates:
        return None
    center_y = (rect.y0 + rect.y1) / 2
    if center_y < candidates[0]["y0"] - 10:
        return None
    row = candidates[-1]
    for index, candidate in enumerate(candidates):
        limit = (
            candidates[index + 1]["y0"] - 8
            if index + 1 < len(candidates)
            else candidate["y1"] + 24
        )
        if candidate["y0"] - 10 <= center_y <= limit:
            row = candidate
            break
    return min(row["letters"], key=lambda item: abs(item[1] - center_x))[0]


def merge_letterless(items: list[dict], page_width: float) -> list[dict]:
    """Junta pedaços da mesma figura de enunciado, sem fundir alternativas."""
    midpoint = page_width / 2

    def same_column(left: pymupdf.Rect, right: pymupdf.Rect) -> bool:
        left_span = left.x0 < midpoint - 10 and left.x1 > midpoint + 10
        right_span = right.x0 < midpoint - 10 and right.x1 > midpoint + 10
        if left_span or right_span:
            return True
        return (left.x1 <= midpoint) == (right.x1 <= midpoint)

    merged = True
    while merged:
        merged = False
        for index, cluster in enumerate(items):
            if cluster["letter"] is not None:
                continue
            for other_index in range(index + 1, len(items)):
                other = items[other_index]
                if other["letter"] is not None or other["page"] != cluster["page"]:
                    continue
                left = pymupdf.Rect(*cluster["rect"])
                right = pymupdf.Rect(*other["rect"])
                if not same_column(left, right):
                    continue
                if not left.intersects(right + (-24, -24, 24, 24)):
                    continue
                union = union_rect(left, right)
                cluster["rect"] = [
                    round(union.x0, 1),
                    round(union.y0, 1),
                    round(union.x1, 1),
                    round(union.y1, 1),
                ]
                cluster["items"] += other["items"]
                if cluster["kind"] != other["kind"]:
                    cluster["kind"] = "composite"
                del items[other_index]
                merged = True
                break
            if merged:
                break
    return items


def load_questions(
    connection: sqlite3.Connection, year: int, day: int
) -> tuple[dict[int, list[sqlite3.Row]], int]:
    low, high = (1, 90) if day == 1 else (91, 180)
    rows = connection.execute(
        """
        select q.id, q.number, q.language_key, q.statement_text
          from questions q join exams e on e.id = q.exam_id
         where e.source = 'inep' and e.year = ?
           and q.number between ? and ?
         order by q.number, q.language_key
        """,
        (year, low, high),
    ).fetchall()
    by_number: dict[int, list[sqlite3.Row]] = defaultdict(list)
    for row in rows:
        by_number[row["number"]].append(row)
    return by_number, len(rows)


def select_question(
    by_number: dict[int, list[sqlite3.Row]], number: int, occurrence: int
) -> tuple[sqlite3.Row | None, str | None]:
    rows = by_number.get(number, [])
    if not rows:
        return None, "questao ausente no banco"
    if number > 5 or len(rows) == 1:
        return (rows[0], None) if occurrence == 1 else (None, "ocorrencia sem linha no banco")
    by_language = {row["language_key"]: row for row in rows}
    if occurrence == 1:
        return by_language.get("ingles") or rows[0], None
    if occurrence == 2:
        row = by_language.get("espanhol")
        return (row, None) if row is not None else (None, "variante espanhol ausente no banco")
    return None, "ocorrencia extra no PDF"


def official_description(statement: str) -> str | None:
    match = DESCRIPTION_RE.search(statement)
    if not match:
        return None
    description = re.sub(r"\s+", " ", match.group(1)).strip()
    return description[:600] if description else None


def crop_cluster(
    pdf: pymupdf.Document,
    page_index: int,
    rect: pymupdf.Rect,
    alt_text: str,
    assets_dir: Path,
    dry_run: bool,
) -> dict:
    page = pdf[page_index]
    pad = 5
    clip = pymupdf.Rect(
        max(12, rect.x0 - pad),
        max(48, rect.y0 - pad),
        min(page.rect.width - 12, rect.x1 + pad),
        min(page.rect.height - 28, rect.y1 + pad),
    )
    if clip.width < 8 or clip.height < 8:
        raise ValueError("recorte muito pequeno")

    pixmap = page.get_pixmap(clip=clip, dpi=200, alpha=False)
    png = pixmap.tobytes("png")
    image = Image.open(io.BytesIO(png)).convert("RGB")
    if image.width > 1200:
        height = round(image.height * 1200 / image.width)
        image = image.resize((1200, height), Image.Resampling.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, "WEBP", quality=84, method=6)
    webp = buffer.getvalue()
    digest = hashlib.sha256(webp).hexdigest()
    relative = Path(digest[:2]) / f"{digest[2:]}.webp"
    target = assets_dir / relative
    if not dry_run:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(webp)
    return {
        "url": f"/assets/{relative.as_posix()}",
        "hash": digest,
        "altText": alt_text,
        "width": image.width,
        "height": image.height,
        "bytes": len(webp),
        "originalBytes": len(png),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--day", type=int, choices=(1, 2), required=True)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    parser.add_argument("--assets", type=Path, default=DEFAULT_ASSETS)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--report", type=Path)
    parser.add_argument(
        "--only",
        help="Lista de números de questão separados por vírgula; processa apenas essas.",
    )
    args = parser.parse_args()

    connection = sqlite3.connect(args.db)
    connection.row_factory = sqlite3.Row
    connection.execute("pragma foreign_keys = on")
    by_number, db_questions = load_questions(connection, args.year, args.day)

    pdf = pymupdf.open(args.pdf)
    anchors: list[Anchor] = []
    for page_index, page in enumerate(pdf):
        for number, x, y in page_anchors(page):
            anchors.append(
                Anchor(
                    number=number,
                    page=page_index,
                    x=x,
                    y=y,
                    column=0 if x < page.rect.width / 2 else 1,
                )
            )
    anchors.sort(key=lambda item: (item.page, item.column, item.y))
    occurrences: Counter[int] = Counter()
    for anchor in anchors:
        occurrences[anchor.number] += 1
        anchor.occurrence = occurrences[anchor.number]

    assigned: dict[tuple[int, int], list[dict]] = defaultdict(list)
    last_anchor_page = max((anchor.page for anchor in anchors), default=-1)
    for page_index, page in enumerate(pdf):
        # A redação ocupa páginas próprias no meio (dia 1) e no fim do caderno.
        if is_essay_page(page):
            continue
        # Folha de respostas/banca após a última questão.
        if page_index > last_anchor_page:
            continue
        for cluster in visual_clusters(page):
            rect = cluster["rect"]
            column = 0 if rect.x0 < page.rect.width / 2 else 1
            prior = [
                anchor
                for anchor in anchors
                if anchor.page < page_index
                or (
                    anchor.page == page_index
                    and (
                        anchor.column < column
                        or (anchor.column == column and anchor.y <= rect.y0)
                    )
                )
            ]
            if not prior:
                continue
            anchor = max(prior, key=lambda item: (item.page, item.column, item.y))
            same_column = [
                item
                for item in anchors
                if item.page == anchor.page
                and item.column == column
                and item.y > anchor.y + 5
            ]
            region_bottom = (
                min(item.y for item in same_column) - 4
                if same_column
                else page.rect.height - 28
            )
            region_top = anchor.y if anchor.page == page_index else 50
            rows = alternative_rows(page, region_top, region_bottom)
            assigned[(anchor.number, anchor.occurrence)].append(
                {
                    "page": page_index,
                    "rect": [round(value, 1) for value in rect],
                    "kind": cluster["kind"],
                    "items": cluster["items"],
                    "letter": letter_for_rect(rows, rect, page.rect.width),
                }
            )

    for items in assigned.values():
        merge_letterless(items, pdf[0].rect.width)

    # Se o caderno tem inglês e espanhol, as ocorrências 1/2 são as variantes.
    only = {
        int(value.strip())
        for value in (args.only or "").split(",")
        if value.strip().isdigit()
    }
    targets: list[dict] = []
    skipped: list[dict] = []
    for (number, occurrence), items in sorted(assigned.items()):
        if only and number not in only:
            continue
        question, reason = select_question(by_number, number, occurrence)
        if question is None:
            skipped.append(
                {
                    "number": number,
                    "occurrence": occurrence,
                    "reason": reason,
                    "assets": len(items),
                }
            )
            continue
        targets.append({"question": question, "items": items})

    if not args.dry_run:
        ids = [item["question"]["id"] for item in targets]
        if ids:
            placeholders = ",".join("?" for _ in ids)
            connection.execute(
                f"delete from assets where question_id in ({placeholders}) "
                "and alt_text like 'ENEM %'",
                ids,
            )

    inserted = 0
    reused = 0
    conflicts = []
    per_question: list[dict] = []
    for target in targets:
        question = target["question"]
        number = question["number"]
        language = question["language_key"]
        description = official_description(question["statement_text"])
        made = []
        for item in target["items"]:
            letter = item["letter"]
            suffix = f", alternativa {letter}" if letter else ""
            if language:
                suffix += f" ({language})"
            label = f"ENEM {args.year} dia {args.day}, questão {number}{suffix}"
            alt = f"{label}: {description}" if description else f"{label} (figura)"
            try:
                asset = crop_cluster(
                    pdf,
                    item["page"],
                    pymupdf.Rect(*item["rect"]),
                    alt,
                    args.assets,
                    args.dry_run,
                )
            except ValueError as error:
                skipped.append(
                    {
                        "number": number,
                        "occurrence": 1,
                        "reason": f"recorte ignorado: {error}",
                        "assets": 0,
                    }
                )
                continue
            existing = connection.execute(
                "select question_id, url from assets where hash = ?", (asset["hash"],)
            ).fetchone()
            if existing is not None:
                if existing["question_id"] != question["id"]:
                    conflicts.append(
                        {
                            "question": number,
                            "language": language,
                            "url": asset["url"],
                            "other_question_id": existing["question_id"],
                        }
                    )
                    continue
                reused += 1
                if not args.dry_run:
                    connection.execute(
                        "update assets set alt_text = ?, alternative_letter = ? where hash = ?",
                        (asset["altText"], letter, asset["hash"]),
                    )
            elif not args.dry_run:
                connection.execute(
                    """
                    insert into assets
                      (question_id, url, hash, alt_text, alternative_letter,
                       width, height, bytes, original_bytes)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        question["id"],
                        asset["url"],
                        asset["hash"],
                        asset["altText"],
                        letter,
                        asset["width"],
                        asset["height"],
                        asset["bytes"],
                        asset["originalBytes"],
                    ),
                )
            inserted += 1
            made.append(
                {
                    "page": item["page"] + 1,
                    "rect": item["rect"],
                    "letter": letter,
                    "url": asset["url"],
                    "width": asset["width"],
                    "height": asset["height"],
                    "bytes": asset["bytes"],
                }
            )

        if not args.dry_run:
            connection.execute(
                """
                update questions set has_image = case
                  when exists (select 1 from assets where question_id = questions.id)
                    or statement_html like '%<img%' then 1 else 0 end
                where id = ?
                """,
                (question["id"],),
            )
        per_question.append(
            {
                "number": number,
                "language": language,
                "question_id": question["id"],
                "assets": made,
            }
        )

    if not args.dry_run:
        connection.commit()

    questions_with_assets = [item for item in per_question if item["assets"]]
    alternative_assets = [
        asset
        for item in per_question
        for asset in item["assets"]
        if asset["letter"] is not None
    ]
    report = {
        "year": args.year,
        "day": args.day,
        "pdf": str(args.pdf),
        "dryRun": args.dry_run,
        "dbQuestions": db_questions,
        "pdfMarkers": len(anchors),
        "attachedQuestions": len(questions_with_assets),
        "attachedAssets": sum(len(item["assets"]) for item in per_question),
        "alternativeAssets": len(alternative_assets),
        "inserted": inserted,
        "reused": reused,
        "conflicts": conflicts,
        "skipped": skipped,
        "questions": per_question,
    }

    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )

    print(
        f"ENEM {args.year} dia {args.day}: {len(questions_with_assets)} questões "
        f"com {sum(len(item['assets']) for item in per_question)} assets "
        f"({len(alternative_assets)} de alternativas); "
        f"inseridos={inserted} reutilizados={reused} conflitos={len(conflicts)} "
        f"ignorados={len(skipped)}"
    )
    for item in skipped:
        print(
            f"  IGNORADO q{item['number']} ocorrência {item['occurrence']}: "
            f"{item['reason']} ({item['assets']} figuras)"
        )
    for conflict in conflicts:
        print(
            f"  CONFLITO q{conflict['question']}: {conflict['url']} já pertence "
            f"à questão {conflict['other_question_id']}"
        )

    connection.close()
    pdf.close()


if __name__ == "__main__":
    main()
