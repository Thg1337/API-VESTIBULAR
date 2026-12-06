"""Sanidade do fallback de gabaritos antigos."""

import sys

sys.path.insert(0, "tools/pdf-ingest")
from extract_fuvest import gabarito_pairs

print(gabarito_pairs("01-A 02 B 03. C A 04 D 05"))
print(gabarito_pairs("01 1 E 01 70 B 01 2 C 01 71 D"))
