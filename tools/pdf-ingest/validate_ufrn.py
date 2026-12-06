"""Validação somente leitura do acervo UFRN importado (publish = 0)."""

import sqlite3

EXPECTED = {1: 60, 2: 44}

connection = sqlite3.connect("data/enem.db")
exams = connection.execute(
    "select id, year, day from exams where source = 'ufrn' order by year, day"
).fetchall()

for exam_id, year, day in exams:
    rows = connection.execute(
        "select number, area, answer, statement_text from questions "
        "where exam_id = ? order by number",
        (exam_id,),
    ).fetchall()
    numbers = [row[0] for row in rows]
    expected = EXPECTED.get(day, max(numbers, default=0))
    missing = [number for number in range(1, expected + 1) if number not in numbers]
    extra = [number for number in numbers if number > expected]
    areas: dict[str, int] = {}
    problems = []
    for number, area, answer, statement in rows:
        areas[area] = areas.get(area, 0) + 1
        alternatives = connection.execute(
            "select letter, text from alternatives where question_id = "
            "(select id from questions where exam_id = ? and number = ?)",
            (exam_id, number),
        ).fetchall()
        letters = [letter for letter, _ in alternatives]
        if len(alternatives) != 4 or sorted(letters) != list("ABCD"):
            problems.append(f"{number}: alternativas {letters}")
        if not statement or not statement.strip():
            problems.append(f"{number}: enunciado vazio")
        if any(not text.strip() for _, text in alternatives):
            problems.append(f"{number}: alternativa vazia")
        if answer and answer not in letters:
            problems.append(f"{number}: gabarito {answer} fora das alternativas")
    print(
        f"{year} dia {day}: {len(rows)} questoes | areas={areas} | "
        f"faltando={missing} | extra={extra} | problemas={problems[:5]}"
    )

connection.close()
