"""Imprime o menor id de questao Fuvest (para validar o endpoint publico)."""

import sqlite3

print(
    sqlite3.connect("data/enem.db")
    .execute("select min(id) from questions where source = 'fuvest'")
    .fetchone()[0]
)
