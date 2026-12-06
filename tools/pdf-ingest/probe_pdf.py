"""Inspeção pontual de um PDF oficial: texto, palavras e tabelas (sem escrita no banco)."""

import sys

import pdfplumber


def main() -> None:
    path = sys.argv[1]
    page_number = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    with pdfplumber.open(path) as pdf:
        print("paginas", len(pdf.pages))
        page = pdf.pages[page_number - 1]
        words = page.extract_words()
        print("palavras_pagina_1", len(words))
        text = page.extract_text() or ""
        print("--- TEXTO (primeiros 2500 chars) ---")
        print(text[:2500])
        print("--- TABELAS ---")
        for table in page.find_tables():
            data = table.extract()
            print("tabela", len(data), "linhas", "primeira", data[0] if data else None)


if __name__ == "__main__":
    main()
