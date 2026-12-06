"""Localiza marcadores QUESTÃO e suas coordenadas x nas páginas de um PDF."""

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
        for index, word in enumerate(words):
            if re.fullmatch(r"QUESTÃO|QUESTA[OÕ]", word["text"], re.I):
                vizinhos = [w["text"] for w in words[index + 1:index + 3]]
                print("marcador", word["text"], "x0", round(word["x0"], 1), "top", round(word["top"], 1), "proximos", vizinhos)
