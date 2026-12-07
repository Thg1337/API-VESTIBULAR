"""Liga a visibilidade da FGV na API conforme decisao do responsavel (2026-12-06).

A licenca permanece 'incerto': nao ha termo oficial da banca. A revisao tambem
permanece pendente (`review_status = 'revisar'`), por decisao explicita do
responsavel. O script apenas registra a decisao no banco de forma auditavel.

Uso: python publish_fgv.py --confirm
"""

import argparse
import sqlite3
from pathlib import Path

NOTES = (
    "Publicacao autorizada pelo responsavel do projeto em 2026-12-06, que assumiu "
    "a responsabilidade pelo uso. A revisao das questoes permanece pendente "
    "(review_status = 'revisar'), tambem por decisao explicita do responsavel. "
    "Nao foi localizado termo oficial da banca para reuso; license_status mantido "
    "como incerto. Ver docs/LICENCAS.md."
)

parser = argparse.ArgumentParser()
parser.add_argument("--confirm", action="store_true", help="aplica a publicacao")
parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
args = parser.parse_args()

if not args.confirm:
    raise SystemExit("Nada foi alterado. Reexecute com --confirm apos a autorizacao.")

connection = sqlite3.connect(args.db)
connection.execute("pragma foreign_keys = on")

before = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'fgv'"
).fetchone()
if before is None:
    connection.close()
    raise SystemExit("Instituicao fgv nao encontrada. Nada foi publicado.")

total = connection.execute(
    "select count(*) from questions where source = 'fgv'"
).fetchone()[0]
exams = connection.execute("select count(*) from exams where source = 'fgv'").fetchone()[0]
answers = connection.execute(
    "select count(*) from questions where source = 'fgv' and answer is not null"
).fetchone()[0]
annulled = connection.execute(
    "select count(*) from questions where source = 'fgv' and status = 'anulada'"
).fetchone()[0]
empty_alternatives = connection.execute(
    "select count(*) from alternatives a join questions q on q.id = a.question_id "
    "where q.source = 'fgv' and trim(coalesce(a.text, '')) = ''"
).fetchone()[0]
if total == 0 or exams == 0:
    connection.close()
    raise SystemExit("Publicacao abortada: nenhuma questao/exame FGV encontrado.")
if answers + annulled != total:
    connection.close()
    raise SystemExit(
        f"Publicacao abortada: {total - answers - annulled} questoes FGV sem gabarito "
        "e sem status de anulada."
    )
if empty_alternatives:
    connection.close()
    raise SystemExit(
        f"Publicacao abortada: {empty_alternatives} alternativas FGV vazias no banco."
    )

updated = connection.execute(
    "update institutions set publish = 1, license_notes = ? where slug = 'fgv'",
    (NOTES,),
).rowcount
if updated != 1:
    connection.rollback()
    connection.close()
    raise SystemExit(f"Esperava 1 instituicao fgv, atualizei {updated}. Nada foi publicado.")
connection.commit()

after = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'fgv'"
).fetchone()
public_questions = connection.execute(
    "select count(*) from questions q "
    "join exams e on q.exam_id = e.id "
    "join institutions i on e.institution_id = i.id "
    "where q.source = 'fgv' and coalesce(i.publish, 1) = 1"
).fetchone()[0]
public_exams = connection.execute(
    "select count(*) from exams e "
    "join institutions i on e.institution_id = i.id "
    "where e.source = 'fgv' and coalesce(i.publish, 1) = 1"
).fetchone()[0]
connection.close()

print("antes", before)
print("depois", after)
print("exames_fgv", exams, "questoes_fgv", total, "com_gabarito", answers, "anuladas", annulled)
print("publicos_fgv", public_exams, "exames", public_questions, "questoes")
