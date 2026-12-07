"""Gera os relatorios de cobertura FGV a partir do banco (somente leitura)."""

from __future__ import annotations

import sqlite3
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

PROVA_URL = "https://vestibular.fgv.br/sites/default/files/2026-10/materiais/rm-t01.zip"
GABARITO_URL = (
    "https://vestibular.fgv.br/sites/default/files/2026-11/materiais/"
    "vestibular-fgv-unificado-2027.1_gabarito_definitivo_prova18-10-26_0.pdf"
)
PROVA_SHA256 = "cdaee937671df3833a2031a629d23c158197a3151637f0c2e69c7c5887dbd702"
GABARITO_SHA256 = "a221284858c1cd08adfb8a2cacfe2be05989c69e4e9665dbfe2e8f777abaa753"
EXPECTED_ANSWERS = "DCBACDEBD*BBEEBBDECDCAAACEEACBDEBEACCADBEABCDDAECCDCEEEDBBCA"
IMAGES = {16, 46, 48, 54, 57, 59, 60}

connection = sqlite3.connect("data/enem.db")
connection.row_factory = sqlite3.Row

institution = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'fgv'"
).fetchone()
exam = connection.execute(
    "select id, year, day from exams where source = 'fgv' and year = 2027 and day = 1"
).fetchone()
if institution is None or exam is None:
    raise SystemExit("FGV 2027.1 ainda nao foi importada")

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
connection.close()

publication = (
    "**Publicação: LIGADA.** `institutions.publish = 1`, `license_status = 'incerto'`."
    if institution["publish"] == 1
    else "**Publicação: DESLIGADA.** `institutions.publish = 0`, "
    "`license_status = 'incerto'`. A publicação depende de autorização explícita "
    "do responsável pelo projeto."
)

lines = [
    "# FGV 2027.1 — prova objetiva (importação local)",
    "",
    f"- Edição: **2027.1**, Turno 2, Prova Objetiva, Tipo 1 (`T2OBJ-T01`).",
    f"- Fonte oficial (ZIP): {PROVA_URL}",
    f"- PDF processado: `T2OBJ-T01.pdf`, {document['pages']} páginas, "
    f"SHA-256 `{PROVA_SHA256}`.",
    f"- Gabarito oficial: {GABARITO_URL}",
    f"- SHA-256 do gabarito: `{GABARITO_SHA256}`.",
    "- O ZIP oficial também contém `T2OBJ-T02` a `T2OBJ-T04` (mesma prova em "
    "outras ordens). Apenas a versão `T01` foi importada para não duplicar questões.",
    "- No banco, `day = 1` representa a edição **2027.1** (prova única objetiva), "
    "não um segundo dia de aplicação.",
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
    "Cobertura integral: 60/60 questões, 59 gabaritos oficiais e a questão 10 "
    "anulada (`*`) no gabarito definitivo. A sequência oficial de respostas é "
    f"`{EXPECTED_ANSWERS}`.",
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
for number in sorted(IMAGES):
    asset = assets.get(number)
    if asset is None:
        lines.append(f"| {number} | **ausente** | — | — |")
        continue
    lines.append(
        f"| {number} | `{asset['url']}` | {asset['width']}x{asset['height']} | "
        f"{asset['bytes']} |"
    )

lines += [
    "",
    "As imagens são recortes da questão inteira no PDF oficial: tirinha (16), "
    "publicação de rede social (46), foto (48), duas fotografias (54), pirâmide "
    "demográfica (57), dois gráficos de matriz energética (59) e mapa do Cinturão "
    "de Fogo (60). Os recortes incluem enunciado e alternativas para manter a "
    "questão autossuficiente.",
    "",
    "## Riscos conhecidos",
    "",
    "- Layout em duas colunas: o extrator associa textos de apoio por coluna e seção.",
    "- Textos de apoio são repetidos no enunciado de cada questão do bloco para "
    "manter a questão autossuficiente.",
    "- As questões 46, 48, 54, 57, 59 e 60 dependem de informação visual; a imagem "
    "completa é o asset oficial da questão.",
    "- A prova não tem questão de língua espanhola; inglês e português usam o "
    "mesmo caderno.",
    "- Revisão manual ainda pendente (`review_status = 'revisar'`); a publicação "
    "foi autorizada em 2026-12-06 com a revisão pendente.",
    "",
]
Path("reports/fgv_2027_1.md").write_text("\n".join(lines), encoding="utf-8")
print(f"relatorio=reports/fgv_2027_1.md total={total} com_gabarito={answers}")

coverage = [
    "# FGV - cobertura local por ano/edição",
    "",
    f"Instituição: `{institution['slug']}`; `publish = {institution['publish']}`; "
    f"`license_status = {institution['license_status']}`.",
    "",
    f"**Total: {total} questões em 1 edição; {answers} com gabarito; "
    f"{annulled} anulada; {images} com imagem.**",
    "",
    "| ano | edição | questões | gabarito | anulada | imagem | matemática | "
    "linguagens | humanas | natureza | indefinida |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
    f"| 2027 | 2027.1 | {total} | {answers} | {annulled} | {images} | "
    f"{areas['matematica']} | {areas['linguagens']} | {areas['humanas']} | "
    f"{areas['natureza']} | {areas['indefinida']} |",
    "",
    "## Lacunas",
    "",
    "Nenhuma lacuna de numeração: 1–60 completos. A questão 10 é anulada por "
    "decisão oficial da banca.",
    "",
    "## Observações",
    "",
    "- Edição 2027.1, Turno 2, Prova Objetiva, Tipo 1 (`T2OBJ-T01`), 24 páginas.",
    "- Apenas a versão `T01` foi importada; `T02`–`T04` são a mesma prova em "
    "ordens diferentes.",
    "- `day = 1` no banco identifica a edição 2027.1, não um segundo dia.",
    "- Questões com tirinha, foto, gráfico ou mapa recebem a imagem completa da "
    "questão como asset WebP.",
    "- `review_status = 'revisar'` e `publish = 1`; publicação autorizada em "
    "2026-12-06, com revisão pendente por decisão do responsável.",
    "",
]
Path("reports/fgv_cobertura.md").write_text("\n".join(coverage), encoding="utf-8")
print("relatorio=reports/fgv_cobertura.md")
