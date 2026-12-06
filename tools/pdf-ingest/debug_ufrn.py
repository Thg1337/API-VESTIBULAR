"""Depura blocos de questões UFRN que o extrator descartou (PyMuPDF)."""

import sys
from pathlib import Path

import pymupdf

sys.path.insert(0, "tools/pdf-ingest")
from extract_ufrn import ALT_RE, MARKER_RE, page_stream

pdf_path = Path(sys.argv[1])
targets = {int(value) for value in sys.argv[2:]}
with pymupdf.open(pdf_path) as pdf:
    stream = "\n".join(page_stream(page) for page in pdf)

markers = list(MARKER_RE.finditer(stream))
for index, marker in enumerate(markers):
    number = int(marker.group(1))
    if number not in targets:
        continue
    end = markers[index + 1].start() if index + 1 < len(markers) else len(stream)
    block = stream[marker.end() : end]
    print("=" * 20, number, "=" * 20)
    print(block[:1800])
    print("ALTERNATIVAS", [(m.group(1), m.start()) for m in ALT_RE.finditer(block)])
