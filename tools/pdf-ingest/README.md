# tools/pdf-ingest

Extração pontual de provas oficiais do INEP com `pdfplumber` (MIT). Nenhum código da enem.dev foi copiado.

Somente os scripts de pipeline documentados aqui são versionados. Ferramentas de
depuração, coleta local e relatórios por edição ficam fora do Git (veja o
`.gitignore`).

O ambiente Python fica **fora do repositório** para economizar disco; recrie quando precisar:

```powershell
python -m venv 'tools\pdf-ingest\.venv'
& 'tools\pdf-ingest\.venv\Scripts\python.exe' -m pip install -r 'tools\pdf-ingest\requirements.txt'
```

Versões fixadas: `pdfplumber==0.11.11` e `pymupdf==2.2` (UFRN). O PyMuPDF é usado apenas nesta ferramenta local de extração; é **AGPL-3.0** e precisa de revisão antes de qualquer redistribuição do repositório. Uso real:

```powershell
& 'tools\pdf-ingest\.venv\Scripts\python.exe' 'tools\pdf-ingest\extract_enem.py' `
  --year 2024 --day 1 --pdf 'data/tmp/prova.pdf' `
  --gabarito 'data/tmp/gabarito.pdf' --out 'data/tmp/2024_d1.json'
```

Cada PDF é baixado um por vez em `data/tmp`, processado e apagado. Nenhuma questão real é gravada neste diretório — os JSONs temporários ficam em `data/tmp` (gitignored) e são importados por `pnpm import:inep`.

## UFRN (COMPERVE)

- `run_ufrn_all.ps1`: baixa e processa os dias 1 e 2 de 2011–2013, um PDF por vez, executa as recuperações e o anexo de imagens, e apaga PDF/gabarito/JSON ao final.
- `recover_ufrn_gaps.py`: recupera as 8 questões com alternativas visuais/equações/frações; `attach_ufrn_images.py` anexa a imagem completa das questões com figura/mapa/charge/tabela.
- `validate_ufrn.py`: confere alternativas, gabarito e cobertura; `review_ufrn.py` gera a auditoria; `approve_ufrn_reviews.py` aprova as questões revisadas.
- `report_ufrn.py` e `report_ufrn_exams.py`: geram a cobertura e os relatórios por exame.
- O importador é `pnpm.cmd ufrn:import`; a publicação foi autorizada em 2026-12-06 e aplicada por `publish_ufrn.py --confirm` (`publish = 1`, `license_status = 'incerto'`).
- Estado: **312 questões**, cobertura integral 60/60 e 44/44, **88 com imagem**, `review_status = 'ok'`.
- Detalhes em `docs/FONTES_ufrn.md`, `reports/ufrn_cobertura.md` e `reports/ufrn_revisao.md`.
