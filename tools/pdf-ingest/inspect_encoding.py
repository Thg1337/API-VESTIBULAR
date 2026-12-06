"""Conta artefatos de codificacao nos enunciados Fuvest (somente leitura)."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
queries = {
    "com_replacement": "select count(*) from questions where source='fuvest' and statement_text like '%�%'",
    "com_cid": "select count(*) from questions where source='fuvest' and statement_text like '%cid:%'",
    "total_fuvest": "select count(*) from questions where source='fuvest'",
}
for label, sql in queries.items():
    print(label, connection.execute(sql).fetchone()[0])

print("por_ano_com_replacement")
for row in connection.execute(
    """
    select e.year, e.day, count(*)
    from questions q join exams e on q.exam_id = e.id
    where q.source = 'fuvest' and q.statement_text like '%�%'
    group by e.year, e.day order by e.year, e.day
    """
):
    print(row)

print("amostras")
for row in connection.execute(
    """
    select e.year, e.day, q.number, substr(q.statement_text, 1, 220)
    from questions q join exams e on q.exam_id = e.id
    where q.source = 'fuvest' and q.statement_text like '%�%'
    order by e.year, e.day, q.number limit 8
    """
):
    print(row)
connection.close()
