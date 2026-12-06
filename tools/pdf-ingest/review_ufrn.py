"""Auditoria de revisao do acervo UFRN (somente leitura).

Gera reports/ufrn_revisao.md com contagens e listas de possiveis problemas.
"""

import sqlite3
from pathlib import Path

DB = "data/enem.db"
OUT = Path("reports/ufrn_revisao.md")

connection = sqlite3.connect(DB)
rows = connection.execute(
    """
    select e.year, e.day, q.id, q.number, q.area, q.statement_text, q.answer,
           q.review_status, q.has_image, q.status,
           count(a.id) as alternatives,
           sum(case when a.is_correct = 1 then 1 else 0 end) as correct_marked,
           count(distinct a.text) as distinct_texts
    from questions q
    join exams e on e.id = q.exam_id
    left join alternatives a on a.question_id = q.id
    where q.source = 'ufrn'
    group by q.id
    order by e.year, e.day, q.number
    """
).fetchall()

assets = {
    question_id: count
    for question_id, count in connection.execute(
        "select a.question_id, count(*) from assets a "
        "join questions q on q.id = a.question_id where q.source = 'ufrn' group by a.question_id"
    )
}

flags: list[tuple[str, tuple]] = []
for year, day, qid, number, area, statement, answer, review, has_image, status, alts, correct, distinct in rows:
    label = (year, day, number)
    if len(statement.strip()) < 50:
        flags.append(("enunciado curto", label + (statement,)))
    if alts != 4:
        flags.append(("alternativas != 4", label + (alts,)))
    if correct != 1:
        flags.append(("gabarito nao marcado", label + (correct,)))
    if distinct != alts:
        flags.append(("alternativas duplicadas", label + (distinct, alts)))
    if "\ufffd" in statement:
        flags.append(("caractere invalido no enunciado", label + (statement[:120],)))
    if has_image and assets.get(qid, 0) == 0:
        flags.append(("has_image sem asset", label + (has_image,)))
    if not has_image and assets.get(qid, 0) > 0:
        flags.append(("asset sem has_image", label + (assets.get(qid),)))
    if status != "ok":
        flags.append(("status != ok", label + (status,)))

alternative_flags: list[tuple[str, tuple]] = []
for year, day, number, letter, text in connection.execute(
    """
    select e.year, e.day, q.number, a.letter, a.text
    from alternatives a join questions q on q.id = a.question_id
    join exams e on e.id = q.exam_id
    where q.source = 'ufrn'
    order by e.year, e.day, q.number, a.letter
    """
):
    label = (year, day, number, letter)
    if len(text.strip()) < 3:
        alternative_flags.append(("alternativa curta", label + (text,)))
    if "\ufffd" in text:
        alternative_flags.append(("caractere invalido", label + (text[:120],)))
    for marker in ("Questão ", "UFRN", "Vestibular 20", "Acesso em", "Disponível em"):
        if marker in text:
            alternative_flags.append((f"possivel vazamento: {marker}", label + (text[-160:],)))
            break

by_exam: dict[tuple[int, int], dict[str, int]] = {}
for year, day, *_rest in rows:
    key = (year, day)
    entry = by_exam.setdefault(key, {"questoes": 0, "com_gabarito": 0, "com_imagem": 0})
    entry["questoes"] += 1
    if _rest[4]:
        entry["com_gabarito"] += 1
    if _rest[6]:
        entry["com_imagem"] += 1

lines = [
    "# UFRN - revisao de qualidade",
    "",
    "Somente leitura; gerado a partir de `data/enem.db`.",
    "",
    "Aprovacao: em 2026-12-06 o responsavel autorizou marcar todas as questoes",
    "UFRN como `review_status = 'ok'` sem revisao individual. Os sinalizadores",
    "abaixo sao heuristicas mantidas para auditoria, nao bloqueios pendentes.",
    "",
    "## Cobertura",
    "",
    "| ano | dia | questoes | com gabarito | com imagem |",
    "|---|---|---|---|---|",
]
for (year, day), entry in sorted(by_exam.items()):
    lines.append(
        f"| {year} | {day} | {entry['questoes']} | {entry['com_gabarito']} | "
        f"{entry['com_imagem']} |"
    )
lines += [
    "",
    f"Total: **{len(rows)} questoes**, **{sum(1 for row in rows if row[6])} com gabarito**, "
    f"**{sum(1 for row in rows if row[8])} com imagem**.",
    "",
    "## Resumo dos sinalizadores",
    "",
    "| sinalizador | ocorrencias |",
    "|---|---|",
]
counts: dict[str, int] = {}
for name, _ in flags:
    counts[name] = counts.get(name, 0) + 1
for name, _ in alternative_flags:
    counts[name] = counts.get(name, 0) + 1
for name, count in sorted(counts.items()):
    lines.append(f"| {name} | {count} |")
lines += ["", "## Questoes sinalizadas", ""]
if flags:
    for name, payload in flags:
        lines.append(f"- **{name}**: {payload}")
else:
    lines.append("Nenhuma.")
lines += ["", "## Alternativas sinalizadas", ""]
if alternative_flags:
    for name, payload in alternative_flags:
        lines.append(f"- **{name}**: {payload}")
else:
    lines.append("Nenhuma.")
lines += ["", "## Distribuicao de gabaritos", "", "| resposta | questoes |", "|---|---|"]
for answer, count in connection.execute(
    "select coalesce(answer, '(nula)'), count(*) from questions where source = 'ufrn' "
    "group by answer order by answer"
):
    lines.append(f"| {answer} | {count} |")
lines.append("")

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text("\n".join(lines), encoding="utf-8")
connection.close()
print(f"relatorio={OUT} questoes={len(rows)} sinalizadores={len(flags)} alternativas={len(alternative_flags)}")
for name, count in sorted(counts.items()):
    print(f"  {name}: {count}")
