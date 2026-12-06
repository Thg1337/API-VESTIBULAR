"""Gera um PDF pesquisável com OCR local (Tesseract pt-BR), preservando o layout."""

import os
import shutil
import sys
from pathlib import Path

import pymupdf
import pytesseract
from PIL import Image

BASE = Path(__file__).resolve().parent
os.environ.setdefault("TESSDATA_PREFIX", str(BASE / "tessdata"))
pytesseract.pytesseract.tesseract_cmd = shutil.which("tesseract") or r"C:\Program Files\Tesseract-OCR\tesseract.exe"


def ocr_pdf(source: Path, target: Path, lang: str = "por", dpi: int = 300) -> int:
    document = pymupdf.open(source)
    output = pymupdf.open()
    for page in document:
        pixmap = page.get_pixmap(dpi=dpi)
        image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
        page_pdf = pytesseract.image_to_pdf_or_hocr(image, extension="pdf", lang=lang)
        ocr_page = pymupdf.open("pdf", page_pdf)
        output.insert_pdf(ocr_page)
        ocr_page.close()
    output.save(target)
    pages = len(output)
    output.close()
    document.close()
    return pages


if __name__ == "__main__":
    source = Path(sys.argv[1])
    target = Path(sys.argv[2])
    pages = ocr_pdf(source, target)
    print(f"ocr={target} paginas={pages}")
