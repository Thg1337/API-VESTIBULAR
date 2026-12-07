"""Validacao somente leitura do acervo FGV importado.

Confere cobertura, alternativas, gabarito oficial, areas, idiomas, imagens e
estado de publicacao. Nao altera o banco.
"""

from __future__ import annotations

import sqlite3
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

EXPECTED_ANSWERS = "DCBACDEBD*BBEEBBDECDCAAACEEACBDEBEACCADBEABCDDAECCDCEEEDBBCA"
EXPECTED_AREAS = {"matematica": 15, "linguagens": 30, "humanas": 15}
EXPECTED_LANGUAGES = {"portugues": 15, "ingles": 15}
EXPECTED_IMAGES = {16, 46, 48, 54, 57, 59, 60}
FORBIDDEN = (
    "VESTIBULAR UNIFICADO FGV",
    "FGV Conhecimento",
    "Turno 2 - Prova Objetiva",
    "T2OBJ-T01 – Página",
)

connection = sqlite3.connect("data/enem.db")
connection.row_factory = sqlite3.Row

problems: list[str] = []
institution = connection.execute(
    "select id, slug, publish, license_status from institutions where slug = 'fgv'"
).fetchone()
if institution is None:
    problems.append("instituicao fgv ausente")
    institution = {"id": None, "publish": None, "license_status": None}

exams = connection.execute(
    "select id, year, day, source from exams where source = 'fgv' order by year, day"
).fetchall()
if len(exams) != 1:
    problems.append(f"esperado 1 exame FGV, encontrado {len(exams)}")
    exam = exams[0] if exams else None
else:
    exam = exams[0]
    if (exam["year"], exam["day"]) != (2027, 1):
        problems.append(f"exame inesperado: {exam['year']} dia {exam['day']}")

if exam is None:
    print("FGV: nenhum exame encontrado")
    raise SystemExit(1)

rows = connection.execute(
    """
    select id, number, area, language, answer, status, statement_text,
           has_image, review_status, external_id
    from questions where exam_id = ? order by number
    """,
    (exam["id"],),
).fetchall()

numbers = [row["number"] for row in rows]
missing = [number for number in range(1, 61) if number not in numbers]
extra = [number for number in numbers if number > 60 or number < 1]
if missing:
    problems.append(f"questoes ausentes: {missing}")
if extra:
    problems.append(f"questoes fora de 1..60: {extra}")
if len(rows) != 60:
    problems.append(f"esperado 60 questoes, encontrado {len(rows)}")

area_counts: dict[str, int] = {}
language_counts: dict[str, int] = {}
answers = 0
annulled = 0
images = 0
asset_hashes: set[str] = set()

for row in rows:
    number = row["number"]
    area = row["area"]
    area_counts[area] = area_counts.get(area, 0) + 1
    if row["language"]:
        language_counts[row["language"]] = language_counts.get(row["language"], 0) + 1
    if row["answer"]:
        answers += 1
    if row["status"] == "anulada":
        annulled += 1
    if row["has_image"]:
        images += 1

    expected = EXPECTED_ANSWERS[number - 1]
    if expected == "*":
        if row["answer"] is not None:
            problems.append(f"q{number}: anulada deveria ter gabarito nulo")
        if row["status"] != "anulada":
            problems.append(f"q{number}: status deveria ser anulada")
    else:
        if row["answer"] != expected:
            problems.append(
                f"q{number}: gabarito {row['answer']!r} != oficial {expected!r}"
            )
        if row["status"] != "ok":
            problems.append(f"q{number}: status {row['status']!r} != ok")

    alternatives = connection.execute(
        "select letter, text from alternatives where question_id = ? order by letter",
        (row["id"],),
    ).fetchall()
    letters = [alternative["letter"] for alternative in alternatives]
    if len(alternatives) != 5 or letters != list("ABCDE"):
        problems.append(f"q{number}: alternativas {letters}")
    if any(not alternative["text"].strip() for alternative in alternatives):
        problems.append(f"q{number}: alternativa vazia")
    if row["answer"] and row["answer"] not in letters:
        problems.append(f"q{number}: gabarito fora das alternativas")

    statement = row["statement_text"] or ""
    if len(statement.strip()) < 40:
        problems.append(f"q{number}: enunciado curto ({len(statement)} caracteres)")
    for token in FORBIDDEN:
        if token in statement:
            problems.append(f"q{number}: cabecalho/rodape no enunciado ({token!r})")
    if statement.lstrip().startswith("Texto para"):
        problems.append(f"q{number}: marcador de texto de apoio no enunciado")

    question_assets = connection.execute(
        "select url, hash, width, height, bytes from assets where question_id = ?",
        (row["id"],),
    ).fetchall()
    expected_image = number in EXPECTED_IMAGES
    if expected_image and not question_assets:
        problems.append(f"q{number}: imagem esperada, nenhum asset encontrado")
    if not expected_image and question_assets:
        problems.append(f"q{number}: asset inesperado ({question_assets[0]['url']})")
    for asset in question_assets:
        if asset["hash"] in asset_hashes:
            problems.append(f"q{number}: hash de asset duplicado")
        asset_hashes.add(asset["hash"])
        if asset["width"] <= 0 or asset["height"] <= 0 or asset["bytes"] <= 0:
            problems.append(f"q{number}: dimensoes/bytes invalidos")
        digest = asset["hash"]
        local = Path("data/assets") / digest[:2] / f"{digest[2:]}.webp"
        if not local.is_file():
            problems.append(f"q{number}: arquivo do asset ausente ({local})")
    if bool(question_assets) != bool(row["has_image"]):
        problems.append(f"q{number}: has_image={row['has_image']} diverge dos assets")

    if row["review_status"] not in ("revisar", "ok"):
        problems.append(f"q{number}: review_status inesperado {row['review_status']!r}")

    if row["external_id"] != f"fgv:2027:1:{number}":
        problems.append(f"q{number}: external_id inesperado {row['external_id']!r}")

if area_counts != EXPECTED_AREAS:
    problems.append(f"areas {area_counts} != {EXPECTED_AREAS}")
if language_counts != EXPECTED_LANGUAGES:
    problems.append(f"idiomas {language_counts} != {EXPECTED_LANGUAGES}")

document = connection.execute(
    "select kind, pages, sha256 from source_documents where exam_id = ?",
    (exam["id"],),
).fetchone()
if document is None:
    problems.append("documento fonte ausente")
else:
    if document["kind"] != "prova":
        problems.append(f"source_documents.kind {document['kind']!r} != 'prova'")
    if document["pages"] != 24:
        problems.append(f"source_documents.pages {document['pages']} != 24")
    if len(document["sha256"] or "") != 64:
        problems.append("source_documents.sha256 invalido")

if institution["publish"] != 0:
    problems.append(f"publish {institution['publish']} != 0 (publicacao nao autorizada)")
if institution["license_status"] != "incerto":
    problems.append(f"license_status {institution['license_status']!r} != 'incerto'")

connection.close()

print(
    f"FGV 2027.1: {len(rows)} questoes | areas={area_counts} | "
    f"idiomas={language_counts} | gabarito={answers} | anuladas={annulled} | "
    f"imagens={images} | publish={institution['publish']} | "
    f"license={institution['license_status']}"
)
if problems:
    print(f"problemas ({len(problems)}):")
    for problem in problems:
        print(f"  - {problem}")
    raise SystemExit(1)
print("problemas=nenhum")
