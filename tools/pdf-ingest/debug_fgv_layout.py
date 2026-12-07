import sys

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

doc = pymupdf.open("data/tmp/T2OBJ-T01.pdf")
for p in [9, 10, 12, 14, 20, 21, 22, 23]:
    print(f"==== pagina {p} ====")
    page = doc[p - 1]
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        y0 = b["bbox"][1]
        if y0 < 20 or y0 > 800:
            continue
        lines = []
        for line in b["lines"]:
            text = "".join(span["text"] for span in line["spans"]).strip()
            if text:
                lines.append(text)
        if not lines:
            continue
        print(f"  x={round(b['bbox'][0])} y={round(y0)}: {' | '.join(lines)[:130]}")
