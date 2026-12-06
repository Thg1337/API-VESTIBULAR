"""Inspeciona anos suspeitos da Fuvest (somente leitura)."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
print("por_ano_gabarito (suspeitos ou sem gabarito)")
for row in connection.execute(
    """
    select e.year, e.day, count(q.id),
           sum(case when q.answer is not null then 1 else 0 end)
    from exams e
    left join questions q on q.exam_id = e.id
    where e.source = 'fuvest'
    group by e.year, e.day
    order by e.year, e.day
    """
):
    if row[2] == 0 or row[0] in (1985, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2002):
        print(row)

print("amostras 1998-2000 dia 1")
for row in connection.execute(
    """
    select e.year, e.day, q.number, substr(q.statement_text, 1, 160), q.answer, q.external_id
    from questions q
    join exams e on q.exam_id = e.id
    where e.source = 'fuvest' and e.year in (1998, 1999, 2000) and e.day = 1
    order by e.year, q.number
    """
):
    print(row)

print("2002 dia 1")
print(
    connection.execute(
        """
        select count(*), sum(case when q.answer is not null then 1 else 0 end)
        from questions q
        join exams e on q.exam_id = e.id
        where e.source = 'fuvest' and e.year = 2002 and e.day = 1
        """
    ).fetchone()
)
connection.close()
