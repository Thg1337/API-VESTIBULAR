import re
import sys

import pdfplumber

path = sys.argv[1]
with pdfplumber.open(path) as pdf:
    print("paginas", len(pdf.pages), "largura", pdf.pages[0].width)
    for page_index in [2, 3, 4]:
        if page_index >= len(pdf.pages):
            continue
        page = pdf.pages[page_index]
        words = page.extract_words()
        print("--- pagina", page_index + 1, "palavras", len(words))
        for word in words:
            if re.fullmatch(r"\{\d{1,3}\}", word["text"]):
                print("marcador", word["text"], "x0", round(word["x0"], 1), "top", round(word["top"], 1))
        text = page.extract_text() or ""
        for line in text.splitlines():
            if re.match(r"^\s*[0-9]{2}\s", line):
                print("alternativa?", repr(line[:110]))
