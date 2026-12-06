"""Procura artefatos de layout nos enunciados/alternativas UFRN."""

import re
import sqlite3

PATTERNS = [
    r"UFRN\s*[»>]?\s*Vestibular",
    r"^\s*\d{1,2}\s*$",
    r"TABELA PERI[OÓ]DICA",
    r"F[OÓ]RMULAS E TABELA",
    r"Espa[cç]o destinado",
    r"Continua[cç][aã]o do espa",
    r"Quest[ãa]o\s*\d",
]

connection = sqlite3.connect("data/enem.db")
rows = connection.execute(
    "select q.exam_id, e.year, e.day, q.number, q.statement_text "
    "from questions q join exams e on e.id = q.exam_id "
    "where q.source = 'ufrn' order by e.year, e.day, q.number"
).fetchall()
found = 0
for exam_id, year, day, number, statement in rows:
    hits = [pattern for pattern in PATTERNS if re.search(pattern, statement, re.IGNORECASE)]
    if hits:
        found += 1
        print(f"{year} d{day} q{number}: {hits} | {statement[:160]}")
print(f"total com artefatos: {found}")
connection.close()
