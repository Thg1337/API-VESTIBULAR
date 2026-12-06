import re
import sys

import pdfplumber

with pdfplumber.open(sys.argv[1]) as pdf:
    for page_index, page in enumerate(pdf.pages):
        text = page.extract_text() or ""
        if re.search(r"QUESTÃO\s+1\b", text, re.I):
            print("pagina", page_index + 1)
            print(text[:2200])
            break
