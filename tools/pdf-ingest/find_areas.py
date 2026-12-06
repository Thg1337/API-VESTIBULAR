import re
import sys

import pdfplumber

with pdfplumber.open(sys.argv[1]) as pdf:
    for page_index, page in enumerate(pdf.pages):
        text = re.sub(r"\(cid:\d+\)", " ", page.extract_text() or "")
        for line in text.splitlines():
            clean = " ".join(line.split())
            if re.search(r"linguagens|humanas|natureza|matem", clean, re.I):
                print(page_index + 1, clean[:150])
