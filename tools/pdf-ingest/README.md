# tools/pdf-ingest

Extração pontual de provas oficiais do INEP com `pdfplumber` (MIT). Nenhum código da enem.dev foi copiado.

O ambiente Python fica **fora do repositório** para economizar disco; recrie quando precisar:

```powershell
& 'D:\Python314\versions\cpython-3.14.10-windows-x86_64-none\python.exe' -m venv 'tools\pdf-ingest\.venv'
& 'tools\pdf-ingest\.venv\Scripts\python.exe' -m pip install -r 'tools\pdf-ingest\requirements.txt'
```

Versão fixada: `pdfplumber==0.11.11` (lida no PyPI). Uso real:

```powershell
& 'tools\pdf-ingest\.venv\Scripts\python.exe' 'tools\pdf-ingest\extract_enem.py' `
  --year 2024 --day 1 --pdf 'data/tmp/prova.pdf' `
  --gabarito 'data/tmp/gabarito.pdf' --out 'data/tmp/2024_d1.json'
```

Cada PDF é baixado um por vez em `data/tmp`, processado e apagado. Nenhuma questão real é gravada neste diretório — os JSONs temporários ficam em `data/tmp` (gitignored) e são importados por `pnpm import:inep`.
