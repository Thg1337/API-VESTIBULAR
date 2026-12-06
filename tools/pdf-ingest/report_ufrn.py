"""Gera reports/ufrn_cobertura.md a partir do banco (somente leitura)."""

import sqlite3
from pathlib import Path

EXPECTED = {1: 60, 2: 44}

connection = sqlite3.connect("data/enem.db")
institution = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'ufrn'"
).fetchone()
rows = connection.execute(
    """
    select e.year, e.day, count(q.id),
           sum(case when q.answer is not null then 1 else 0 end),
           sum(case when q.area = 'linguagens' then 1 else 0 end),
           sum(case when q.area = 'humanas' then 1 else 0 end),
           sum(case when q.area = 'natureza' then 1 else 0 end),
           sum(case when q.area = 'matematica' then 1 else 0 end),
           sum(case when q.area = 'indefinida' then 1 else 0 end)
    from exams e
    left join questions q on q.exam_id = e.id
    where e.source = 'ufrn'
    group by e.year, e.day
    order by e.year, e.day
    """
).fetchall()
numbers = {
    (year, day): {
        number
        for (number,) in connection.execute(
            "select q.number from questions q join exams e on e.id = q.exam_id "
            "where e.source = 'ufrn' and e.year = ? and e.day = ?",
            (year, day),
        )
    }
    for year, day in [(row[0], row[1]) for row in rows]
}
connection.close()

total = sum(row[2] for row in rows)
answers = sum(row[3] or 0 for row in rows)
lines = [
    "# UFRN - cobertura local por ano/dia",
    "",
    f"Instituicao: `{institution[0]}`; `publish = {institution[1]}`; "
    f"`license_status = {institution[2]}`.",
    "",
    f"**Total: {total} questoes em {len(rows)} exames/dias; {answers} com gabarito.**",
    "",
    "| ano | dia | questoes | gabarito | linguagens | humanas | natureza | matematica | indefinida |",
    "|---|---|---|---|---|---|---|---|---|",
]
for year, day, row_total, row_answers, languages, humanas, nature, math, undefined in rows:
    lines.append(
        f"| {year} | {day} | {row_total} | {row_answers or 0} | "
        f"{languages or 0} | {humanas or 0} | {nature or 0} | {math or 0} | "
        f"{undefined or 0} |"
    )
lines += [
    "",
    "## Lacunas por limitacao de extracao",
    "",
    "| ano | dia | numeros ausentes |",
    "|---|---|---|",
]
for year, day, *_ in rows:
    expected = EXPECTED.get(day, max(numbers[(year, day)], default=0))
    missing = sorted(set(range(1, expected + 1)) - numbers[(year, day)])
    lines.append(f"| {year} | {day} | {', '.join(map(str, missing)) or 'nenhuma'} |")
lines += [
    "",
    "Dia 1: Ciencias da Natureza/Matematica + 12 Linguagens (variante Ingles). "
    "Dia 2: Ciencias Humanas + 20 Linguagens. O dia 3 e discursivo e nao entra no "
    "modelo de multipla escolha.",
    "Anos 2002-2010 usam PDFs por combinacao de disciplinas e ainda nao foram processados.",
    "Questoes com alternativas apenas em imagem foram omitidas; nenhum dado foi inventado.",
    "Publicacao autorizada explicitamente pelo responsavel em 2026-12-06; "
    "`license_status` permanece incerto.",
    "",
]
Path("reports/ufrn_cobertura.md").write_text("\n".join(lines), encoding="utf-8")
print(f"relatorio=reports/ufrn_cobertura.md total={total} com_gabarito={answers}")
