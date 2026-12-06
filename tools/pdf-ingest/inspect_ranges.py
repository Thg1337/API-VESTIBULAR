"""Mostra faixa de numeros e URLs por ano/dia da Fuvest (somente leitura)."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
for row in connection.execute(
    """
    select e.year, e.day, count(q.id), min(q.number), max(q.number),
           (select group_concat(sd.url, ' | ')
              from source_documents sd where sd.exam_id = e.id)
    from exams e
    left join questions q on q.exam_id = e.id
    where e.source = 'fuvest' and e.year between 1994 and 2002
    group by e.year, e.day
    order by e.year, e.day
    """
):
    print(row)
connection.close()
