"""Conta palavras por página para distinguir texto de digitalização."""

import sys

import pdfplumber

path = sys.argv[1]
with pdfplumber.open(path) as pdf:
    print("paginas", len(pdf.pages))
    for index, page in enumerate(pdf.pages, 1):
        text = page.extract_text() or ""
        print(index, len(text.split()))
