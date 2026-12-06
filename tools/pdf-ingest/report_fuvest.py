"""Gera reports/fuvest_cobertura.md a partir do banco (somente leitura)."""

import sqlite3
from pathlib import Path

connection = sqlite3.connect("data/enem.db")
institution = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'fuvest'"
).fetchone()
rows = connection.execute(
    """
    select e.year, e.day, count(q.id) as total,
           sum(case when q.answer is not null then 1 else 0 end) as com_gabarito,
           sum(case when q.status = 'anulada' then 1 else 0 end) as anuladas
    from exams e
    left join questions q on q.exam_id = e.id
    where e.source = 'fuvest'
    group by e.year, e.day
    order by e.year, e.day
    """
).fetchall()
connection.close()

total = sum(row[2] for row in rows)
com_gabarito = sum(row[3] or 0 for row in rows)
anuladas = sum(row[4] or 0 for row in rows)

lines = [
    "# Fuvest - cobertura local por ano/dia",
    "",
    f"Instituicao: `{institution[0]}`; `publish = {institution[1]}`; "
    f"`license_status = {institution[2]}`.",
    "",
    f"**Total: {total} questoes em {len(rows)} exames/dias; "
    f"{com_gabarito} com gabarito oficial; {anuladas} anuladas.**",
    "",
    "| ano | dia | questoes | com gabarito | anuladas |",
    "|---|---|---|---|---|",
]
for year, day, row_total, row_answers, row_anuladas in rows:
    lines.append(f"| {year} | {day} | {row_total} | {row_answers or 0} | {row_anuladas or 0} |")

lines += [
    "",
    f"Gerado de `data/enem.db`; instituicao "
    f"{'publicada na API' if institution[1] == 1 else 'nao publicada'} "
    f"(`publish = {institution[1]}`). Anos sem texto extraivel foram recuperados "
    "com OCR local quando possivel; o que falhou permanece fora, sem invencao de dados. "
    "Detalhes em `reports/fuvest_ocr.md`.",
    "",
]
Path("reports/fuvest_cobertura.md").write_text("\n".join(lines), encoding="utf-8")
print(f"relatorio=reports/fuvest_cobertura.md total={total} com_gabarito={com_gabarito}")
