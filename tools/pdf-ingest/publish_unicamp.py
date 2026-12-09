"""Liga a visibilidade da Unicamp na API conforme decisao do responsavel (2026-12-09).

A licenca permanece 'incerto': as provas vieram de espelho e nao ha termo oficial
da banca. A revisao tambem permanece pendente (`review_status = 'revisar'`). O
script apenas registra a decisao no banco de forma auditavel.

Uso: python publish_unicamp.py --confirm
"""

import argparse
import sqlite3
from pathlib import Path

NOTES = (
    "Publicacao autorizada pelo responsavel do projeto em 2026-12-09, que assumiu "
    "a responsabilidade pelo uso. Provas da Comvest obtidas de espelho (Brasil "
    "Escola); nenhum PDF foi baixado de comvest.unicamp.br. Nao foi localizado "
    "termo oficial da banca para reuso; license_status mantido como incerto e "
    "revisao pendente (review_status = 'revisar'). Ver docs/LICENCAS.md e "
    "docs/FONTES_unicamp.md."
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
    "select slug, publish, license_status from institutions where slug = 'unicamp'"
).fetchone()
if before is None:
    connection.close()
    raise SystemExit("Instituicao unicamp nao encontrada. Nada foi publicado.")

total = connection.execute(
    "select count(*) from questions where source = 'unicamp'"
).fetchone()[0]
exams = connection.execute("select count(*) from exams where source = 'unicamp'").fetchone()[0]
answers = connection.execute(
    "select count(*) from questions where source = 'unicamp' and answer is not null"
).fetchone()[0]
annulled = connection.execute(
    "select count(*) from questions where source = 'unicamp' and status = 'anulada'"
).fetchone()[0]
empty_alternatives = connection.execute(
    "select count(*) from alternatives a join questions q on q.id = a.question_id "
    "where q.source = 'unicamp' and trim(coalesce(a.text, '')) = ''"
).fetchone()[0]
if total == 0 or exams == 0:
    connection.close()
    raise SystemExit("Publicacao abortada: nenhuma questao/exame Unicamp encontrado.")
if answers + annulled != total:
    connection.close()
    raise SystemExit(
        f"Publicacao abortada: {total - answers - annulled} questoes Unicamp sem gabarito "
        "e sem status de anulada."
    )
if empty_alternatives:
    connection.close()
    raise SystemExit(
        f"Publicacao abortada: {empty_alternatives} alternativas Unicamp vazias no banco."
    )

updated = connection.execute(
    "update institutions set publish = 1, license_notes = ? where slug = 'unicamp'",
    (NOTES,),
).rowcount
if updated != 1:
    connection.rollback()
    connection.close()
    raise SystemExit(f"Esperava 1 instituicao unicamp, atualizei {updated}. Nada foi publicado.")
connection.commit()

after = connection.execute(
    "select slug, publish, license_status from institutions where slug = 'unicamp'"
).fetchone()
public_questions = connection.execute(
    "select count(*) from questions q "
    "join exams e on q.exam_id = e.id "
    "join institutions i on e.institution_id = i.id "
    "where q.source = 'unicamp' and coalesce(i.publish, 1) = 1"
).fetchone()[0]
public_exams = connection.execute(
    "select count(*) from exams e "
    "join institutions i on e.institution_id = i.id "
    "where e.source = 'unicamp' and coalesce(i.publish, 1) = 1"
).fetchone()[0]
connection.close()

print("antes", before)
print("depois", after)
print("exames_unicamp", exams, "questoes_unicamp", total, "com_gabarito", answers, "anuladas", annulled)
print("publicos_unicamp", public_exams, "exames", public_questions, "questoes")
