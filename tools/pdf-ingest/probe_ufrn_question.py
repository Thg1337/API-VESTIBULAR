"""Localiza paginas de questoes UFRN e opcionalmente renderiza recortes/OCR."""

import argparse
import os
import sys
from pathlib import Path

import pymupdf

sys.path.insert(0, "tools/pdf-ingest")
from extract_ufrn import MARKER_RE, page_stream


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path)
    parser.add_argument("numbers", nargs="+", type=int)
    parser.add_argument("--render-dir", type=Path)
    parser.add_argument("--dpi", type=int, default=220)
    parser.add_argument("--ocr", action="store_true")
    args = parser.parse_args()

    if args.ocr:
        import pytesseract
        from PIL import Image

        base = Path("tools/pdf-ingest").resolve()
        os.environ.setdefault("TESSDATA_PREFIX", str(base / "tessdata"))
        pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

    if args.render_dir:
        args.render_dir.mkdir(parents=True, exist_ok=True)

    with pymupdf.open(args.pdf) as pdf:
        for page_index, page in enumerate(pdf):
            text = page_stream(page)
            found = [number for number in args.numbers if f"Questão {number}" in text]
            if not found:
                continue
            print(f"--- pagina {page_index + 1} questoes={found} ---")
            for number in found:
                matches = list(MARKER_RE.finditer(text))
                for index, marker in enumerate(matches):
                    if int(marker.group(1)) != number:
                        continue
                    end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
                    excerpt = text[marker.end() : end]
                    print(f"[q{number}] {excerpt[:1200]}")
            if args.render_dir:
                pix = page.get_pixmap(dpi=args.dpi)
                target = args.render_dir / f"page_{page_index + 1}.png"
                pix.save(target)
                print("render", target, pix.width, pix.height)
                if args.ocr:
                    import pytesseract
                    from PIL import Image

                    image = Image.open(target)
                    ocr_text = pytesseract.image_to_string(image, lang="por")
                    ocr_path = target.with_suffix(".txt")
                    ocr_path.write_text(ocr_text, encoding="utf-8")
                    print("ocr", ocr_path, len(ocr_text))


if __name__ == "__main__":
    main()
