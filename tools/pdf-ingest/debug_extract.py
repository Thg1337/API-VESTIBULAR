import sys
from pathlib import Path

sys.path.insert(0, "tools/pdf-ingest")
from extract_fuvest import extract

questions, pages = extract(Path(sys.argv[1]))
numbers = [q["number"] for q in questions]
print("questoes", len(questions), "paginas", pages)
print("primeiros", numbers[:10])
print("tem2", 2 in numbers, "tem4", 4 in numbers)
