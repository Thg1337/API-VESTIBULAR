import sys

import pdfplumber

with pdfplumber.open(sys.argv[1]) as pdf:
    for page_index, page in enumerate(pdf.pages):
        text = page.extract_text() or ""
        for line in text.splitlines():
            if "opção" in line.lower() or "ingles" in line.lower() or "inglês" in line.lower():
                print(page_index + 1, repr(line[:160]))
