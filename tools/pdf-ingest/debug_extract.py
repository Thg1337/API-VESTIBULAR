"""Mostra, por marcador, quantas alternativas o extrator encontrou."""

import sys

import pdfplumber

sys.path.insert(0, "tools/pdf-ingest")
from extract_fuvest import ALT_RE, MARKER_RE, alt_letter, column_lines, marker_number

path = sys.argv[1]
with pdfplumber.open(path) as pdf:
    columns = []
    for page in pdf.pages:
        for left in (True, False):
            columns.append(column_lines(page, left))

stream = "\n".join(columns)
matches = list(MARKER_RE.finditer(stream))
print("marcadores", len(matches))
ok = 0
for index, match in enumerate(matches):
    number = marker_number(match)
    start = match.end()
    end = matches[index + 1].start() if index + 1 < len(matches) else len(stream)
    block = stream[start:end].split("#####")[0]
    first = ALT_RE.search(block)
    rest = block[first.start() :] if first else ""
    letters = [alt_letter(item) for item in ALT_RE.finditer(rest)]
    if len(letters) == 5 and sorted(letters) == list("ABCDE"):
        ok += 1
    else:
        print("numero", number, "letras", letters)
print("ok", ok, "de", len(matches))
