"""Remove os exames Fuvest 2013/2014 gravados como dia 2 por engano (link de indice)."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
connection.execute("pragma foreign_keys = on")
rows = connection.execute(
    "select id, year, day from exams where source = 'fuvest' and year in (2013, 2014) and day = 2"
).fetchall()
print("exames_a_remover", rows)

with connection:
    for exam_id, year, day in rows:
        questions = connection.execute(
            "select count(*) from questions where exam_id = ?", (exam_id,)
        ).fetchone()[0]
        documents = connection.execute(
            "select count(*) from source_documents where exam_id = ?", (exam_id,)
        ).fetchone()[0]
        print("removendo", year, "dia", day, "questoes", questions, "documentos", documents)
        connection.execute("delete from source_documents where exam_id = ?", (exam_id,))
        connection.execute("delete from questions where exam_id = ?", (exam_id,))
        connection.execute("delete from exams where id = ?", (exam_id,))

print("fuvest_restante", connection.execute("select count(*) from questions where source = 'fuvest'").fetchone()[0])
connection.close()
