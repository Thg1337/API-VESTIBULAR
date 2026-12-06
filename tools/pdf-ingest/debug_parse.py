import sys

import pdfplumber

sys.path.insert(0, "tools/pdf-ingest")
from extract_fuvest import ALT_RE, MARKER_RE, column_lines, marker_number

with pdfplumber.open(sys.argv[1]) as pdf:
    columns = []
    for page in pdf.pages:
        columns.append(column_lines(page, True))
        columns.append(column_lines(page, False))
stream = "\n".join(columns)
matches = list(MARKER_RE.finditer(stream))
for index, match in enumerate(matches):
    number = marker_number(match)
    if number not in (2, 4):
        continue
    end = matches[index + 1].start() if index + 1 < len(matches) else len(stream)
    block = stream[match.end():end].split("#####")[0]
    first = ALT_RE.search(block)
    rest = block[first.start():] if first else ""
    letters = [m.group(1) for m in ALT_RE.finditer(rest)]
    print(number, "alternativas", len(letters), letters, "stmt", len(block[:first.start()] if first else block))
