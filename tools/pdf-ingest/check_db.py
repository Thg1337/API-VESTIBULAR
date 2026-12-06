"""Conferência somente leitura: totais por banca e instituições publicadas."""

import sqlite3

connection = sqlite3.connect("data/enem.db")
for label, sql in [
    ("enem_total", "select count(*) from questions where source in ('enem.dev', 'inep')"),
    ("fuvest", "select count(*) from questions where source = 'fuvest'"),
    (
        "fuvest_publicadas",
        "select count(*) from questions q "
        "join exams e on q.exam_id = e.id "
        "join institutions i on e.institution_id = i.id "
        "where q.source = 'fuvest' and coalesce(i.publish, 1) = 1",
    ),
    ("exames_fuvest", "select count(*) from exams where source = 'fuvest'"),
    ("ufrn", "select count(*) from questions where source = 'ufrn'"),
    ("ufrn_publicadas", "select count(*) from questions q join exams e on q.exam_id = e.id "
                        "join institutions i on e.institution_id = i.id "
                        "where q.source = 'ufrn' and coalesce(i.publish, 1) = 1"),
    ("exames_ufrn", "select count(*) from exams where source = 'ufrn'"),
]:
    print(label, connection.execute(sql).fetchone()[0])
print("instituicoes", connection.execute("select slug, publish, license_status from institutions").fetchall())
print("por_source", connection.execute("select source, count(*) from questions group by source order by source").fetchall())
print("por_exame", connection.execute("select source, count(*) from exams group by source order by source").fetchall())
print(
    "fuvest_por_ano",
    connection.execute(
        "select e.year, e.day, count(q.id) from exams e "
        "left join questions q on q.exam_id = e.id "
        "where e.source = 'fuvest' group by e.year, e.day order by e.year, e.day"
    ).fetchall(),
)
print(
    "ufrn_por_ano",
    connection.execute(
        "select e.year, e.day, count(q.id), "
        "sum(case when q.answer is not null then 1 else 0 end) "
        "from exams e left join questions q on q.exam_id = e.id "
        "where e.source = 'ufrn' group by e.year, e.day order by e.year, e.day"
    ).fetchall(),
)
connection.close()
