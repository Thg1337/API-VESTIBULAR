# Fontes oficiais — UFRN (COMPERVE)

## Páginas e condições

- Portal: `https://www.comperve.ufrn.br/`
- Acervo de vestibulares realizados: `https://www.comperve.ufrn.br/conteudo/vest_anteriores.php`
- Anos listados: **2002–2013** (cada ano tem página `provas/provas<ano>.php` e páginas de gabarito por dia).
- `robots.txt`: **404** em 2026-12-06 (arquivo ausente; nenhuma regra declarada).
- Licença: **INCERTO**; rodapé com © COMPERVE/UFRN e sem termo de reuso localizado.
- Estado no banco: `publish = 1` e `license_status = 'incerto'`. **Publicada na API em 2026-12-06 por autorização explícita do responsável**, que assumiu a responsabilidade pelo uso.

## Estrutura do acervo (2011–2013)

Página de provas: `https://www.comperve.ufrn.br/conteudo/provas/provas<ano>.php`

- Dia 1: PDFs por língua estrangeira (`<ano>/dia1Espanhol.pdf`, `dia1Frances.pdf`, `dia1Ingles.pdf`) e gabarito (`<ano>/dia1.php`).
- Dia 2: `<ano>/dia2.pdf` e gabarito (`<ano>/dia2.php`).
- Dia 3: cadernos por área (`dia3B.pdf`, `dia3H1.pdf`, `dia3H2*.pdf`, `dia3T1.pdf`, `dia3T2.pdf`) e gabaritos.
- Respostas esperadas da 2ª fase: `exp*.pdf`.

### Estrutura dos cadernos processados

- **2011–2013, dia 1 (variante Inglês):** 60 questões objetivas, majoritariamente Ciências da Natureza/Matemática (44–47) e 12 de Linguagens (inglês).
- **2011–2013, dia 2:** 44 questões objetivas, 20 de Linguagens e 24 de Ciências Humanas (2011 ficou com 23 por limitação de layout).
- **Dia 3:** discursivo, sem alternativas; fora do modelo de múltipla escolha da API.
- **2002–2010:** PDFs por combinação de disciplinas (ex.: `InglesHistoriaGeografia.pdf`), ainda não processados. O formato consolidado `dia2.pdf` existe em 2011–2013.

## Cobertura local (2026-12-06)

| ano | dia | questões | com gabarito |
|---|---|---|---|
| 2011 | 1 | 58 | 58 |
| 2011 | 2 | 43 | 43 |
| 2012 | 1 | 56 | 56 |
| 2012 | 2 | 44 | 44 |
| 2013 | 1 | 59 | 59 |
| 2013 | 2 | 44 | 44 |

**Total: 304 questões em 6 exames/dias, todas com gabarito oficial.**

Questões omitidas por não terem texto extraível nas alternativas (apenas imagem/vetor):

- 2011 dia 1: 4, 16
- 2011 dia 2: 31
- 2012 dia 1: 1, 8, 20, 21
- 2013 dia 1: 46

Nenhum dado foi inventado. As áreas vêm dos cabeçalhos de seção do próprio PDF; quando ausentes, usa-se o intervalo do caderno como fallback.

## Extração e limpeza

- `tools/pdf-ingest/extract_ufrn.py`: PyMuPDF, reconstrução por blocos/faixas (duas colunas no topo e largura total na base), remoção de rodapés, cortes de textos de apoio e descarte de alternativas vazias.
- `tools/pdf-ingest/run_ufrn_all.ps1`: baixa um PDF por vez, extrai, importa e apaga o PDF/gabarito/JSON.
- `tools/pdf-ingest/validate_ufrn.py`: confere 4 alternativas, gabarito, enunciado e lacunas por ano/dia.
- `tools/pdf-ingest/report_ufrn.py`: gera `reports/ufrn_cobertura.md`.
- `tools/pdf-ingest/publish_ufrn.py`: liga `institutions.publish = 1` de forma auditável, mantendo `license_status = 'incerto'`.
- Importador: `src/ufrn/import.ts` (`pnpm.cmd ufrn:import`), `source = 'ufrn'`, `external_id = ufrn:<ano>:<dia>:<numero>`, `review_status = 'revisar'`, `has_image = 0`.
- O dia 1 de 2013 colide com a Fuvest no par `(ano, dia)`; a migration `0005_exams_year_day_source.sql` inclui `source` na chave única de `exams`.

## Decisão de escopo

- V1 concluída com os dias 1 e 2 de 2011–2013 (variante Inglês).
- Publicação autorizada explicitamente pelo responsável em 2026-12-06: `publish = 1`, `license_status` mantido como **incerto**. A decisão está registrada em `docs/LICENCAS.md`, `license_notes` e no script auditável `publish_ufrn.py`.
- As questões seguem com `review_status = 'revisar'`; a publicação não equivale a revisão manual completa. Cobertura e lacunas continuam documentadas acima.
