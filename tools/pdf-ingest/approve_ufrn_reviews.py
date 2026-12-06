"""Aprova a revisao das questoes UFRN conforme autorizacao do responsavel.

Uso: python approve_ufrn_reviews.py --confirm

A decisao do usuario em 2026-12-06 foi aprovar todas as questoes ainda marcadas
como 'revisar'. O script so altera review_status; nao muda texto, gabarito ou
publicacao. Antes de aplicar, confere a integridade estrutural minima.
"""

import argparse
import sqlite3
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--confirm", action="store_true", help="aplica a aprovacao")
parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
args = parser.parse_args()

if not args.confirm:
    raise SystemExit("Nada foi alterado. Reexecute com --confirm apos a autorizacao.")

connection = sqlite3.connect(args.db)
connection.execute("pragma foreign_keys = on")

total = connection.execute("select count(*) from questions where source = 'ufrn'").fetchone()[0]
answers = connection.execute(
    "select count(*) from questions where source = 'ufrn' and answer is not null"
).fetchone()[0]
empty_statements = connection.execute(
    "select count(*) from questions where source = 'ufrn' and trim(statement_text) = ''"
).fetchone()[0]
bad_alternatives = connection.execute(
    """
    select count(*) from (
      select q.id
      from questions q left join alternatives a on a.question_id = q.id
      where q.source = 'ufrn'
      group by q.id
      having count(a.id) != 4
         or sum(case when trim(coalesce(a.text, '')) = '' then 1 else 0 end) > 0
         or sum(case when a.is_correct = 1 then 1 else 0 end) != 1
    )
    """
).fetchone()[0]

if total == 0 or answers != total or empty_statements or bad_alternatives:
    connection.close()
    raise SystemExit(
        "Aprovacao abortada: "
        f"total={total}, gabaritos={answers}, enunciados_vazios={empty_statements}, "
        f"questoes_com_alternativas_invalidas={bad_alternatives}."
    )

updated = connection.execute(
    "update questions set review_status = 'ok' "
    "where source = 'ufrn' and review_status != 'ok'"
).rowcount
connection.commit()
remaining = connection.execute(
    "select count(*) from questions where source = 'ufrn' and review_status != 'ok'"
).fetchone()[0]
status_counts = connection.execute(
    "select review_status, count(*) from questions where source = 'ufrn' group by review_status"
).fetchall()
connection.close()

print(f"aprovadas={updated} restantes_como_revisar={remaining} status={status_counts}")
