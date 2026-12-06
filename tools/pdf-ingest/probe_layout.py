import sys

import pdfplumber

with pdfplumber.open(sys.argv[1]) as pdf:
    page = pdf.pages[int(sys.argv[2]) - 1]
    print((page.extract_text(layout=True) or "")[:3500])
