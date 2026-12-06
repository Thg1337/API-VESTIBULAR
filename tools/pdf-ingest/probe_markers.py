"""Mostra marcadores Questao N e inicio de cada pagina de um PDF."""

import re
import sys

import pdfplumber

path = sys.argv[1]
with pdfplumber.open(path) as pdf:
    for index, page in enumerate(pdf.pages, 1):
        text = page.extract_text() or ""
        markers = re.findall(r"Quest[ãa]o\s+(\d{1,3})", text, re.IGNORECASE)
        first = " ".join(text.split())[:90]
        print(index, len(text.split()), markers[:30], first)
