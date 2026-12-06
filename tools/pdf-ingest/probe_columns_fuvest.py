import re
import sys

import pdfplumber

path = sys.argv[1]
pages = [int(x) for x in sys.argv[2:]] or [5]

with pdfplumber.open(path) as pdf:
    for page_number in pages:
        page = pdf.pages[page_number - 1]
        words = []
        for word in page.extract_words():
            text = re.sub(r"\(cid:\d+\)", "", word["text"]).strip()
            if not text:
                continue
            words.append({"text": text, "x0": word["x0"], "top": word["top"]})
        print("=== pagina", page_number, "===")
        for side, condition in [("ESQ", lambda x: x < 300), ("DIR", lambda x: x >= 300)]:
            selected = [w for w in words if condition(w["x0"])]
            selected.sort(key=lambda w: (round(w["top"] / 3), w["x0"]))
            lines = []
            current_top = None
            current = []
            for word in selected:
                if current_top is None or abs(word["top"] - current_top) <= 4:
                    current.append(word["text"])
                    current_top = word["top"] if current_top is None else current_top
                else:
                    lines.append(" ".join(current))
                    current = [word["text"]]
                    current_top = word["top"]
            if current:
                lines.append(" ".join(current))
            print("---", side)
            print("\n".join(lines)[:2600])
