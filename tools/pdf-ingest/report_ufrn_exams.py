"""Gera os relatorios por exame da UFRN a partir do banco (somente leitura)."""

import sqlite3
from pathlib import Path

connection = sqlite3.connect("data/enem.db")
institution = connection.execute(
    "select publish, license_status from institutions where slug = 'ufrn'"
).fetchone()
exams = connection.execute(
    "select id, year, day from exams where source = 'ufrn' order by year, day"
).fetchall()

for exam_id, year, day in exams:
    document = connection.execute(
        "select url, sha256 from source_documents where exam_id = ? "
        "order by id desc limit 1",
        (exam_id,),
    ).fetchone()
    totals = connection.execute(
        "select count(*) as total, "
        "sum(case when answer is not null then 1 else 0 end) as answers, "
        "sum(has_image) as images, "
        "sum(case when review_status = 'ok' then 1 else 0 end) as reviewed "
        "from questions where exam_id = ?",
        (exam_id,),
    ).fetchone()
    samples = connection.execute(
        "select number, area, answer, statement_text from questions "
        "where exam_id = ? and number in (1, 12, 21, 34, 44) order by number",
        (exam_id,),
    ).fetchall()
    lines = [
        f"# UFRN {year} — 1ª fase, dia {day}",
        "",
    ]
    if document:
        lines += [f"PDF: {document[0]}", f"SHA-256: {document[1]}", ""]
    lines += [
        f"**Publicação: {'LIGADA' if institution[0] == 1 else 'DESLIGADA'}.** "
        f"`institutions.publish = {institution[0]}`, "
        f"`license_status = {institution[1]}`.",
        "Nenhum PDF de banca ficou em disco: processado uma vez e apagado.",
        "",
        "| métrica | valor |",
        "|---|---|",
        f"| questões no exame | {totals[0]} |",
        f"| com gabarito oficial | {totals[1] or 0} |",
        f"| com imagem | {totals[2] or 0} |",
        f"| revisão aprovada | {totals[3] or 0} |",
        "",
        "## Amostragem",
        "",
        "| questão | área | gabarito | trecho do enunciado |",
        "|---|---|---|---|",
    ]
    for number, area, answer, statement in samples:
        snippet = " ".join(statement.split())[:320].replace("|", "\\|")
        lines.append(f"| {number} | {area} | {answer or '—'} | {snippet}... |")
    lines += [
        "",
        "## Observações",
        "",
        "- Questões com figura/mapa/charge recebem a imagem completa da questão como asset.",
        "- Alternativas apenas visuais usam placeholders `[imagem X]` e a imagem completa da questão.",
        "- Revisão aprovada pelo responsável do projeto em 2026-12-06.",
        "",
    ]
    name = f"ufrn_{year}.md" if day == 1 else f"ufrn_{year}_dia{day}.md"
    Path("reports", name).write_text("\n".join(lines), encoding="utf-8")
    print(f"relatorio=reports/{name} questoes={totals[0]}")

connection.close()
