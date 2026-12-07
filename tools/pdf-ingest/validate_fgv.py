"""Validacao somente leitura do acervo FGV importado.

Le o manifesto tools/pdf-ingest/fgv_editions.json e confere, por edicao,
cobertura, alternativas, gabarito oficial, areas, idiomas, imagens, documento
fonte e estado de publicacao. Nao altera o banco.

Uso: python validate_fgv.py [--db data/enem.db]
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

FORBIDDEN = (
    "VESTIBULAR UNIFICADO FGV",
    "FGV Conhecimento",
    "Turno 2 - Prova Objetiva",
    "T2OBJ-T01",
)
MANIFEST = Path(__file__).with_name("fgv_editions.json")

parser = argparse.ArgumentParser()
parser.add_argument("--db", type=Path, default=Path("data/enem.db"))
args = parser.parse_args()

manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
expected_sections = manifest["expected_sections"]
expected_languages = manifest["expected_languages"]
expected_editions = {(edition["year"], edition["day"]) for edition in manifest["editions"]}

connection = sqlite3.connect(args.db)
connection.row_factory = sqlite3.Row

problems: list[str] = []
institution = connection.execute(
    "select id, slug, publish, license_status from institutions where slug = 'fgv'"
).fetchone()
if institution is None:
    problems.append("instituicao fgv ausente")
    institution = {"id": None, "publish": None, "license_status": None}
else:
    if institution["publish"] != 1:
        problems.append(f"publish {institution['publish']} != 1 (publicacao autorizada)")
    if institution["license_status"] != "incerto":
        problems.append(f"license_status {institution['license_status']!r} != 'incerto'")

exams = connection.execute(
    "select id, year, day, source from exams where source = 'fgv' order by year, day"
).fetchall()
found_editions = {(exam["year"], exam["day"]) for exam in exams}
for edition in sorted(expected_editions - found_editions):
    problems.append(f"exame FGV ausente: {edition[0]} dia {edition[1]}")
for edition in sorted(found_editions - expected_editions):
    problems.append(f"exame FGV fora do manifesto: {edition[0]} dia {edition[1]}")

asset_hashes: set[str] = set()
totals = {"questions": 0, "answers": 0, "annulled": 0, "images": 0}

for meta in manifest["editions"]:
    label = meta["label"]
    year = meta["year"]
    day = meta["day"]
    exam = connection.execute(
        "select id from exams where source = 'fgv' and year = ? and day = ?", (year, day)
    ).fetchone()
    if exam is None:
        continue

    rows = connection.execute(
        """
        select id, number, area, language, answer, status, statement_text,
               has_image, review_status, external_id, answer_verified, phase,
               question_type
        from questions where exam_id = ? order by number
        """,
        (exam["id"],),
    ).fetchall()
    numbers = [row["number"] for row in rows]
    missing = [number for number in range(1, 61) if number not in numbers]
    extra = [number for number in numbers if number > 60 or number < 1]
    if missing:
        problems.append(f"{label}: questoes ausentes: {missing}")
    if extra:
        problems.append(f"{label}: questoes fora de 1..60: {extra}")
    if len(rows) != 60:
        problems.append(f"{label}: esperado 60 questoes, encontrado {len(rows)}")

    area_counts: dict[str, int] = {}
    language_counts: dict[str, int] = {}
    edition_answers = 0
    edition_annulled = 0
    edition_images = 0

    for row in rows:
        number = row["number"]
        area = row["area"]
        area_counts[area] = area_counts.get(area, 0) + 1
        if row["language"]:
            language_counts[row["language"]] = language_counts.get(row["language"], 0) + 1
        if row["answer"]:
            edition_answers += 1
        if row["status"] == "anulada":
            edition_annulled += 1
        if row["has_image"]:
            edition_images += 1

        expected = meta["answers"][number - 1]
        if expected == "*":
            if row["answer"] is not None:
                problems.append(f"{label} q{number}: anulada deveria ter gabarito nulo")
            if row["status"] != "anulada":
                problems.append(f"{label} q{number}: status deveria ser anulada")
        else:
            if row["answer"] != expected:
                problems.append(
                    f"{label} q{number}: gabarito {row['answer']!r} != oficial {expected!r}"
                )
            if row["status"] != "ok":
                problems.append(f"{label} q{number}: status {row['status']!r} != ok")

        if row["answer_verified"] != 1:
            problems.append(f"{label} q{number}: answer_verified != 1")
        if row["phase"] != "objetiva":
            problems.append(f"{label} q{number}: phase {row['phase']!r} != 'objetiva'")
        if row["question_type"] != "multipla_escolha":
            problems.append(
                f"{label} q{number}: question_type {row['question_type']!r} "
                "!= 'multipla_escolha'"
            )
        if row["external_id"] != f"fgv:{year}:{day}:{number}":
            problems.append(f"{label} q{number}: external_id inesperado {row['external_id']!r}")

        alternatives = connection.execute(
            "select letter, text, is_correct from alternatives where question_id = ? order by letter",
            (row["id"],),
        ).fetchall()
        letters = [alternative["letter"] for alternative in alternatives]
        if len(alternatives) != 5 or letters != list("ABCDE"):
            problems.append(f"{label} q{number}: alternativas {letters}")
        if any(not alternative["text"].strip() for alternative in alternatives):
            problems.append(f"{label} q{number}: alternativa vazia")
        if row["answer"] and row["answer"] not in letters:
            problems.append(f"{label} q{number}: gabarito fora das alternativas")
        correct = [alternative["letter"] for alternative in alternatives if alternative["is_correct"]]
        expected_correct = [row["answer"]] if row["answer"] else []
        if correct != expected_correct:
            problems.append(f"{label} q{number}: is_correct {correct} != {expected_correct}")

        statement = row["statement_text"] or ""
        if len(statement.strip()) < 30:
            problems.append(f"{label} q{number}: enunciado curto ({len(statement)} caracteres)")
        for token in FORBIDDEN:
            if token in statement:
                problems.append(f"{label} q{number}: cabecalho/rodape no enunciado ({token!r})")
        if not meta.get("allow_passage_markers") and statement.lstrip().startswith(
            ("Texto para", "Texto responder")
        ):
            problems.append(f"{label} q{number}: marcador de texto de apoio no enunciado")

        question_assets = connection.execute(
            "select url, hash, width, height, bytes from assets where question_id = ?",
            (row["id"],),
        ).fetchall()
        expected_image = number in set(meta["images"])
        if expected_image and not question_assets:
            problems.append(f"{label} q{number}: imagem esperada, nenhum asset encontrado")
        if not expected_image and question_assets:
            problems.append(
                f"{label} q{number}: asset inesperado ({question_assets[0]['url']})"
            )
        for asset in question_assets:
            if asset["hash"] in asset_hashes:
                problems.append(f"{label} q{number}: hash de asset duplicado")
            asset_hashes.add(asset["hash"])
            if asset["width"] <= 0 or asset["height"] <= 0 or asset["bytes"] <= 0:
                problems.append(f"{label} q{number}: dimensoes/bytes invalidos")
            digest = asset["hash"]
            local = Path("data/assets") / digest[:2] / f"{digest[2:]}.webp"
            if not local.is_file():
                problems.append(f"{label} q{number}: arquivo do asset ausente ({local})")
        if bool(question_assets) != bool(row["has_image"]):
            problems.append(
                f"{label} q{number}: has_image={row['has_image']} diverge dos assets"
            )

        if row["review_status"] != "revisar":
            problems.append(
                f"{label} q{number}: review_status {row['review_status']!r} != 'revisar'"
            )

    if area_counts != expected_sections:
        problems.append(f"{label}: areas {area_counts} != {expected_sections}")
    if language_counts != expected_languages:
        problems.append(f"{label}: idiomas {language_counts} != {expected_languages}")

    document = connection.execute(
        "select url, kind, pages, sha256 from source_documents where exam_id = ?",
        (exam["id"],),
    ).fetchone()
    if document is None:
        problems.append(f"{label}: documento fonte ausente")
    else:
        if document["kind"] != "prova":
            problems.append(f"{label}: source_documents.kind {document['kind']!r} != 'prova'")
        if document["pages"] != meta["pages"]:
            problems.append(
                f"{label}: source_documents.pages {document['pages']} != {meta['pages']}"
            )
        if document["sha256"] != meta["source_sha256"]:
            problems.append(f"{label}: source_documents.sha256 diverge do manifesto")
        if document["url"] != meta["source_url"]:
            problems.append(f"{label}: source_documents.url diverge do manifesto")

    totals["questions"] += len(rows)
    totals["answers"] += edition_answers
    totals["annulled"] += edition_annulled
    totals["images"] += edition_images
    print(
        f"FGV {label}: {len(rows)} questoes | areas={area_counts} | "
        f"idiomas={language_counts} | gabarito={edition_answers} | "
        f"anuladas={edition_annulled} | imagens={edition_images}"
    )

connection.close()

print(
    f"TOTAL FGV: {totals['questions']} questoes | gabarito={totals['answers']} | "
    f"anuladas={totals['annulled']} | imagens={totals['images']} | "
    f"publish={institution['publish']} | license={institution['license_status']}"
)
if problems:
    print(f"problemas ({len(problems)}):")
    for problem in problems:
        print(f"  - {problem}")
    raise SystemExit(1)
print("problemas=nenhum")
