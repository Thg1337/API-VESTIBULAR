"""Auditoria rapida de qualidade do texto UFRN."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
print("--- maiores alternativas ---")
for row in connection.execute(
    "select e.year, e.day, q.number, a.letter, length(a.text), substr(a.text,1,160) "
    "from alternatives a join questions q on q.id = a.question_id "
    "join exams e on e.id = q.exam_id where q.source = 'ufrn' "
    "order by length(a.text) desc limit 8"
):
    print(row)
print("--- menores enunciados ---")
for row in connection.execute(
    "select e.year, e.day, q.number, length(q.statement_text), substr(q.statement_text,1,160) "
    "from questions q join exams e on e.id = q.exam_id where q.source = 'ufrn' "
    "order by length(q.statement_text) asc limit 8"
):
    print(row)
print("--- alternativas duplicadas na mesma questao ---")
for row in connection.execute(
    "select e.year, e.day, q.number, count(distinct a.text) as distintos, count(*) as total "
    "from alternatives a join questions q on q.id = a.question_id "
    "join exams e on e.id = q.exam_id where q.source = 'ufrn' "
    "group by q.id having distintos < total"
):
    print(row)
print("--- possiveis restos de instrucao/citacao ---")
for row in connection.execute(
    "select e.year, e.day, q.number, a.letter, substr(a.text,-180) "
    "from alternatives a join questions q on q.id = a.question_id "
    "join exams e on e.id = q.exam_id where q.source = 'ufrn' "
    "and (a.text like '%As questões%' or a.text like '%[Adaptado]%' "
    "or a.text like '%p. %' or a.text like '%Acesso em%')"
):
    print(row)
connection.close()
