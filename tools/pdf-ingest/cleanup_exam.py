"""Remove as questoes de um exame para permitir reimportacao limpa.

Uso: python cleanup_exam.py --year 1998 --day 1 --source fuvest --confirm
"""

import argparse
import sqlite3
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--year", type=int, required=True)
parser.add_argument("--day", type=int, required=True)
parser.add_argument("--source", required=True, choices=["fuvest", "ufrn"])
parser.add_argument("--confirm", action="store_true")
parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
args = parser.parse_args()

connection = sqlite3.connect(args.db)
connection.execute("pragma foreign_keys = on")
exam = connection.execute(
    "select id from exams where year = ? and day = ? and source = ?",
    (args.year, args.day, args.source),
).fetchone()
if exam is None:
    raise SystemExit("exame nao encontrado; nada foi alterado")
count = connection.execute(
    "select count(*) from questions where exam_id = ?", (exam[0],)
).fetchone()[0]
if not args.confirm:
    raise SystemExit(f"dry-run: {count} questoes seriam removidas de {args.year} dia {args.day}")
removed = connection.execute(
    "delete from questions where exam_id = ?", (exam[0],)
).rowcount
connection.commit()
remaining = connection.execute(
    "select count(*) from questions where exam_id = ?", (exam[0],)
).fetchone()[0]
print(f"ano={args.year} dia={args.day} removidas={removed} restantes={remaining}")
connection.close()
