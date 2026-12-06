"""Liga a visibilidade da Fuvest na API conforme decisão do responsável (2026-12-06).

A licença permanece 'incerto': não há termo oficial da banca. O objetivo é apenas
registrar a decisão no banco de forma auditável, sem alterar o status da licença.

Uso: python publish_fuvest.py --confirm
"""

import argparse
import sqlite3
from pathlib import Path

NOTES = (
    "Publicacao autorizada pelo responsavel do projeto em 2026-12-06, que assumiu "
    "a responsabilidade pelo uso. Nao foi localizado termo oficial da banca para "
    "reuso; license_status mantido como incerto. Ver docs/LICENCAS.md."
)

parser = argparse.ArgumentParser()
parser.add_argument("--confirm", action="store_true", help="aplica a publicação")
parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
args = parser.parse_args()

if not args.confirm:
    raise SystemExit("Nada foi alterado. Reexecute com --confirm apos a autorizacao.")

connection = sqlite3.connect(args.db)
connection.execute("pragma foreign_keys = on")
updated = connection.execute(
    "update institutions set publish = 1, license_notes = ? where slug = 'fuvest'",
    (NOTES,),
).rowcount
if updated != 1:
    connection.rollback()
    raise SystemExit(f"Esperava 1 instituicao fuvest, atualizei {updated}. Nada foi publicado.")
connection.commit()
print(
    "instituicao",
    connection.execute(
        "select slug, publish, license_status from institutions where slug = 'fuvest'"
    ).fetchone(),
)
print(
    "questoes_publicas_fuvest",
    connection.execute(
        "select count(*) from questions q "
        "join exams e on q.exam_id = e.id "
        "join institutions i on e.institution_id = i.id "
        "where q.source = 'fuvest' and coalesce(i.publish, 1) = 1"
    ).fetchone()[0],
)
connection.close()
