"""Lista números extraídos e letras das alternativas."""

import sys
from pathlib import Path

sys.path.insert(0, "tools/pdf-ingest")
from extract_fuvest import extract

questions, _pages, _stats = extract(Path(sys.argv[1]))
for question in questions:
    letters = "".join(item["letter"] for item in question["alternatives"])
    print(question["number"], letters, len(question["statementMarkdown"]))
print("total", len(questions))
