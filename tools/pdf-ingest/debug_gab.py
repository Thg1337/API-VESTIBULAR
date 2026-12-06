import sys
from pathlib import Path

sys.path.insert(0, "tools/pdf-ingest")
from extract_fuvest import gabarito_v1

answers = gabarito_v1(Path(sys.argv[1]))
keys = sorted(answers)
print("total", len(keys), "min", keys[0] if keys else None, "max", keys[-1] if keys else None)
print("amostra", [(n, answers[n]) for n in keys[:3]], [(n, answers[n]) for n in keys[-3:]])
