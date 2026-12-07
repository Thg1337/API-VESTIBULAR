import sys

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")

doc = pymupdf.open("data/tmp/T2OBJ-T01.pdf")
for index, page in enumerate(doc, 1):
    images = []
    for block in page.get_text("dict")["blocks"]:
        if block["type"] == 1:
            images.append(tuple(round(value) for value in block["bbox"]))
    if images:
        print(index, images)
