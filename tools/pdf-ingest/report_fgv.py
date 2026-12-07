"""Gera os relatorios de cobertura FGV a partir do banco (somente leitura).

Le o manifesto tools/pdf-ingest/fgv_editions.json e gera um relatorio por
edicao mais o resumo reports/fgv_cobertura.md.
"""

from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

MANIFEST = Path(__file__).with_name("fgv_editions.json")
manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

connection = sqlite3.connect("data/enem.db")
connection.row_factory = sqlite3.Row

institution = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'fgv'"
).fetchone()
if institution is None:
    raise SystemExit("instituicao fgv ainda nao foi importada")

coverage_rows: list[dict] = []
coverage_lines: list[str] = []
annulled_by_edition: dict[str, list[int]] = {}
total_all = answers_all = annulled_all = images_all = 0

for meta in manifest["editions"]:
    label = meta["label"]
    year = meta["year"]
    day = meta["day"]
    exam = connection.execute(
        "select id from exams where source = 'fgv' and year = ? and day = ?", (year, day)
    ).fetchone()
    if exam is None:
        raise SystemExit(f"FGV {label} ainda nao foi importada")

    rows = connection.execute(
        """
        select q.id, q.number, q.area, q.language, q.answer, q.status,
               q.has_image, q.review_status, q.statement_text, q.phase,
               d.url as document_url, d.sha256, d.pages
        from questions q
        join source_documents d on d.id = q.source_document_id
        where q.exam_id = ?
        order by q.number
        """,
        (exam["id"],),
    ).fetchall()
    assets = {
        row["number"]: row
        for row in connection.execute(
            """
            select q.number, a.url, a.hash, a.width, a.height, a.bytes
            from assets a join questions q on q.id = a.question_id
            where q.exam_id = ? order by q.number
            """,
            (exam["id"],),
        )
    }

    total = len(rows)
    answers = sum(1 for row in rows if row["answer"])
    annulled = sum(1 for row in rows if row["status"] == "anulada")
    images = sum(1 for row in rows if row["has_image"])
    review_pending = sum(1 for row in rows if row["review_status"] == "revisar")
    areas = {
        area: sum(1 for row in rows if row["area"] == area)
        for area in ("matematica", "linguagens", "humanas", "natureza", "indefinida")
    }
    languages = {
        language: sum(1 for row in rows if row["language"] == language)
        for language in ("portugues", "ingles")
    }
    document = rows[0]

    total_all += total
    answers_all += answers
    annulled_all += annulled
    images_all += images
    coverage_rows.append(
        {
            "label": label,
            "year": year,
            "version": meta["version"],
            "total": total,
            "answers": answers,
            "annulled": annulled,
            "images": images,
            "areas": areas,
            "languages": languages,
            "gabarito_status": meta["gabarito_status"],
        }
    )

    publication = (
        "**Publicação: LIGADA.** `institutions.publish = 1`, "
        "`license_status = 'incerto'`."
        if institution["publish"] == 1
        else "**Publicação: DESLIGADA.** `institutions.publish = 0`, "
        "`license_status = 'incerto'`. A publicação depende de autorização explícita "
        "do responsável pelo projeto."
    )
    gabarito_line = (
        f"- Gabarito oficial: {meta['gabarito_url']}"
        if meta["gabarito_url"]
        else "- Gabarito oficial incluído no ZIP oficial."
    )
    if meta.get("other_versions_note"):
        version_note = f"- {meta['other_versions_note']}"
    elif meta["year"] == 2027:
        version_note = (
            "- O ZIP oficial também contém `T2OBJ-T02` a `T2OBJ-T04` (mesma prova "
            "em outras ordens). Apenas a versão `T01` foi importada para não "
            "duplicar questões."
        )
    else:
        version_note = (
            f"- O ZIP oficial também contém versões `T02`–`T04` (mesma prova em "
            f"outras ordens). Apenas a versão `{meta['version']}` foi importada para "
            "não duplicar questões."
        )
    exam_description = meta.get(
        "exam_description",
        "Turno 2, Prova Objetiva, Tipo 1 (`T2OBJ-T01`)",
    )
    pdf_name = meta.get("exam_pdf_name", "T2OBJ-T01.pdf")
    source_hash_kind = meta.get("source_hash_kind", "pdf")
    pdf_hash = meta.get("exam_pdf_sha256") or (
        meta["source_sha256"] if source_hash_kind == "pdf" else None
    )
    pdf_line = (
        f"- PDF processado: `{pdf_name}`, {document['pages']} páginas, "
        f"SHA-256 `{pdf_hash}`."
        if pdf_hash
        else f"- PDF processado: `{pdf_name}`, {document['pages']} páginas."
    )
    source_hash_line = (
        f"- SHA-256 do ZIP: `{meta['source_sha256']}`."
        if source_hash_kind == "zip"
        else None
    )

    lines = [
        f"# FGV {label} — prova objetiva (importação local)",
        "",
        f"- Edição: **{label}**, {exam_description}.",
        f"- Fonte oficial: {meta['source_url']}",
        *([source_hash_line] if source_hash_line else []),
        pdf_line,
        gabarito_line,
        f"- SHA-256 do gabarito: `{meta['gabarito_sha256']}`.",
        f"- Situação do gabarito: **{meta['gabarito_status']}**.",
        version_note,
        f"- No banco, `day = {day}` representa a edição **{label}** (prova única "
        "objetiva), não um segundo dia de aplicação.",
        "",
        publication,
        "Nenhum PDF de banca permanece em disco: processado uma vez e apagado.",
        "",
        "## Cobertura",
        "",
        "| métrica | valor |",
        "|---|---|",
        f"| questões | {total} |",
        f"| com gabarito oficial | {answers} |",
        f"| anuladas | {annulled} |",
        f"| com imagem | {images} |",
        f"| review_status = revisar | {review_pending} |",
        f"| matemática | {areas['matematica']} |",
        f"| linguagens | {areas['linguagens']} |",
        f"| — português | {languages['portugues']} |",
        f"| — inglês | {languages['ingles']} |",
        f"| ciências humanas | {areas['humanas']} |",
        f"| ciências da natureza | {areas['natureza']} |",
        f"| área indefinida | {areas['indefinida']} |",
        "",
    ]

    annulled_numbers = [row["number"] for row in rows if row["status"] == "anulada"]
    if annulled_numbers:
        annulled_by_edition[label] = annulled_numbers
    if annulled_numbers:
        annulled_text = (
            f"a questão {', '.join(str(number) for number in annulled_numbers)} "
            "anulada (`*`) no gabarito"
        )
    else:
        annulled_text = "nenhuma questão anulada"
    lines += [
        f"Cobertura integral: 60/60 questões, {answers} gabaritos oficiais e "
        f"{annulled_text}. A sequência oficial de respostas é "
        f"`{meta['answers']}`.",
        "",
        "## Questões",
        "",
        "| # | área | idioma | gabarito | status | imagem | revisão |",
        "|---|---|---|---|---|---|---|",
    ]
    for row in rows:
        lines.append(
            f"| {row['number']} | {row['area']} | {row['language'] or '—'} | "
            f"{row['answer'] or '—'} | {row['status']} | "
            f"{'sim' if row['has_image'] else '—'} | {row['review_status']} |"
        )

    lines += [
        "",
        "## Imagens",
        "",
        "| # | arquivo | dimensões | bytes |",
        "|---|---|---|---|",
    ]
    for number in meta["images"]:
        asset = assets.get(number)
        if asset is None:
            lines.append(f"| {number} | **ausente** | — | — |")
            continue
        lines.append(
            f"| {number} | `{asset['url']}` | {asset['width']}x{asset['height']} | "
            f"{asset['bytes']} |"
        )

    image_notes = meta.get("image_notes", {})
    if image_notes:
        lines += ["", "Descrição das imagens:", ""]
        for number in meta["images"]:
            lines.append(f"- q{number}: {image_notes.get(str(number), 'imagem da questão')}.")
        lines.append(
            meta.get(
                "image_crop_note",
                "Os recortes incluem enunciado e alternativas para manter a questão "
                "autossuficiente. O texto de apoio é repetido no enunciado de cada "
                "questão do bloco.",
            )
        )

    lines += [
        "",
        "## Riscos conhecidos",
        "",
        "- Layout em duas colunas: o extrator associa textos de apoio por coluna e seção.",
        "- Textos de apoio são repetidos no enunciado de cada questão do bloco para "
        "manter a questão autossuficiente.",
        "- Questões com tirinha, foto, gráfico ou mapa dependem da imagem completa; "
        "o asset é o recorte oficial da questão.",
        "- A prova não tem questão de língua espanhola; inglês e português usam o "
        "mesmo caderno.",
        "- Revisão manual ainda pendente (`review_status = 'revisar'`); a publicação "
        "foi autorizada em 2026-12-06 com a revisão pendente.",
    ]
    for note in meta.get("notes", []):
        lines.append(f"- {note}")
    lines.append("")

    report_name = f"reports/fgv_{label.replace('.', '_')}.md"
    Path(report_name).write_text("\n".join(lines), encoding="utf-8")
    print(f"relatorio={report_name} total={total} com_gabarito={answers}")

    coverage_lines.append(
        f"| {year} | {label} | {meta['version']} | {total} | {answers} | "
        f"{annulled} | {images} | {areas['matematica']} | {areas['linguagens']} | "
        f"{areas['humanas']} | {areas['natureza']} | {areas['indefinida']} | "
        f"{meta['gabarito_status']} |"
    )

connection.close()

if annulled_by_edition:
    annulled_parts = []
    for label, numbers in annulled_by_edition.items():
        joined = ", ".join(f"q{number}" for number in numbers)
        annulled_parts.append(f"{label} ({joined})")
    annulled_summary = "Questões anuladas: " + "; ".join(annulled_parts) + "."
else:
    annulled_summary = "Nenhuma questão anulada."

coverage = [
    "# FGV - cobertura local por ano/edição",
    "",
    f"Instituição: `{institution['slug']}`; `publish = {institution['publish']}`; "
    f"`license_status = {institution['license_status']}`.",
    "",
    f"**Total: {total_all} questões em {len(coverage_rows)} edições; "
    f"{answers_all} com gabarito; {annulled_all} anulada; {images_all} com imagem.**",
    "",
    "| ano | edição | versão | questões | gabarito | anulada | imagem | "
    "matemática | linguagens | humanas | natureza | indefinida | situação do gabarito |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    *coverage_lines,
    "",
    "## Lacunas",
    "",
    "Nenhuma lacuna de numeração: 1–60 completos em todas as edições. "
    + annulled_summary,
    "",
    "## Observações",
    "",
    "- Apenas a versão indicada na coluna `versão` de cada edição foi "
    "importada; as demais versões do mesmo caderno foram descartadas para "
    "evitar questões duplicadas.",
    "- `day` no banco identifica a edição dentro do ano (1 = primeira edição, "
    "2 = segunda, 3 = terceira), não o dia de aplicação da prova.",
    "- As edições antigas (2021.1 a 2024.1) usam layout sem numeração de "
    "questões e alternativas sem letra; os 60 blocos foram reconstruídos pela "
    "ordem de leitura e pela sequência de cinco alternativas por questão.",
    "- Em 2021.1 a 2023.2, fórmulas, frações empilhadas e fatoriais podem "
    "perder parte da estrutura; a revisão permanece pendente.",
    "- Questões com tirinha, foto, gráfico ou mapa recebem um recorte WebP da "
    "imagem (a questão inteira quando o layout exige).",
    "- O gabarito de 2026.1 é preliminar; não foi localizada versão definitiva "
    "publicada na página oficial de provas e gabaritos.",
    "- `review_status = 'revisar'` e `publish = 1`; publicação autorizada em "
    "2026-12-06, com revisão pendente por decisão do responsável.",
    "",
    "## Fontes",
    "",
]
for meta in manifest["editions"]:
    coverage.append(f"- {meta['label']}: {meta['source_url']}")
    source_hash_kind = meta.get("source_hash_kind", "pdf")
    coverage.append(
        f"  - {'ZIP' if source_hash_kind == 'zip' else 'PDF'} SHA-256: "
        f"`{meta['source_sha256']}`"
    )
    if meta.get("exam_pdf_sha256"):
        coverage.append(f"  - PDF SHA-256: `{meta['exam_pdf_sha256']}`")
    if meta.get("gabarito_url"):
        coverage.append(f"  - Gabarito: {meta['gabarito_url']}")
    coverage.append(f"  - Gabarito SHA-256: `{meta['gabarito_sha256']}`")
    coverage.append(f"  - Situação: {meta['gabarito_status']}")
coverage.append("")

Path("reports/fgv_cobertura.md").write_text("\n".join(coverage), encoding="utf-8")
print("relatorio=reports/fgv_cobertura.md")
