"""Lista questões Fuvest cujo exam_id não corresponde ao ano/dia do external_id."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
rows = connection.execute(
    """
    select q.external_id, q.exam_id, e.year, e.day
    from questions q
    join exams e on q.exam_id = e.id
    where q.source = 'fuvest'
      and (
        e.year != cast(substr(q.external_id, 8, 4) as integer)
        or e.day != cast(substr(q.external_id, 13, 1) as integer)
      )
    order by q.external_id
    """
).fetchall()
print("inconsistentes", len(rows))
for row in rows[:50]:
    print(row)
connection.close()
