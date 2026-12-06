"""Gera os relatorios de cobertura UFRN a partir do banco (somente leitura)."""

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
           sum(case when q.area = 'indefinida' then 1 else 0 end),
           sum(case when q.has_image = 1 then 1 else 0 end)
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
images = sum(row[9] or 0 for row in rows)
lines = [
    "# UFRN - cobertura local por ano/dia",
    "",
    f"Instituicao: `{institution[0]}`; `publish = {institution[1]}`; "
    f"`license_status = {institution[2]}`.",
    "",
    f"**Total: {total} questoes em {len(rows)} exames/dias; {answers} com gabarito; "
    f"{images} com imagem.**",
    "",
    "| ano | dia | questoes | gabarito | imagem | linguagens | humanas | natureza | matematica | indefinida |",
    "|---|---|---|---|---|---|---|---|---|---|",
]
for (
    year,
    day,
    row_total,
    row_answers,
    languages,
    humanas,
    nature,
    math,
    undefined,
    row_images,
) in rows:
    lines.append(
        f"| {year} | {day} | {row_total} | {row_answers or 0} | {row_images or 0} | "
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
    "Figuras, mapas, charges e tabelas recebem a imagem completa da questao como asset; "
    "alternativas apenas visuais usam placeholders `[imagem X]`.",
    "Revisao aprovada pelo responsavel do projeto em 2026-12-06; "
    "`license_status` permanece incerto.",
    "",
]
Path("reports/ufrn_cobertura.md").write_text("\n".join(lines), encoding="utf-8")
print(f"relatorio=reports/ufrn_cobertura.md total={total} com_gabarito={answers}")

for day in (1, 2):
    day_rows = [row for row in rows if row[1] == day]
    day_lines = [
        f"# UFRN - dia {day}" + (" (variante Ingles)" if day == 1 else ""),
        "",
        "Prova + gabarito oficiais da COMPERVE. Um PDF por vez, apagado ao final. "
        "Publicacao autorizada em 2026-12-06; licenca incerta; revisao aprovada.",
        "",
        "| ano | arquivo | questoes | com gabarito | com imagem | areas | numeros ausentes |",
        "|---|---|---|---|---|---|---|",
    ]
    file_name = "dia1Ingles.pdf" if day == 1 else "dia2.pdf"
    for year, _, row_total, row_answers, languages, humanas, nature, math, undefined, row_images in day_rows:
        areas = ", ".join(
            f"{name}={value}"
            for name, value in (
                ("linguagens", languages),
                ("humanas", humanas),
                ("natureza", nature),
                ("matematica", math),
                ("indefinida", undefined),
            )
            if value
        )
        expected = EXPECTED[day]
        missing = sorted(set(range(1, expected + 1)) - numbers[(year, day)])
        day_lines.append(
            f"| {year} | {file_name} | {row_total} | {row_answers or 0} | "
            f"{row_images or 0} | {areas} | {', '.join(map(str, missing)) or 'nenhuma'} |"
        )
    day_lines.append("")
    Path(f"reports/ufrn_dia{day}.md").write_text("\n".join(day_lines), encoding="utf-8")
    print(f"relatorio=reports/ufrn_dia{day}.md")
