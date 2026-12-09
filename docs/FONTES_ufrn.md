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

- **2011–2013, dia 1 (variante Inglês):** 60 questões objetivas, 48 de Ciências da Natureza/Matemática e 12 de Linguagens (inglês).
- **2011–2013, dia 2:** 44 questões objetivas, 20 de Linguagens e 24 de Ciências Humanas.
- **Dia 3:** discursivo, sem alternativas; fora do modelo de múltipla escolha da API.
- **2002–2010:** PDFs por combinação de disciplinas (ex.: `InglesHistoriaGeografia.pdf`), ainda não processados. O formato consolidado `dia2.pdf` existe em 2011–2013.

## Cobertura publicada (2026-12-06)

| ano | dia | questões | com gabarito | com imagem |
|---|---|---|---|---|
| 2011 | 1 | 60 | 60 | 17 |
| 2011 | 2 | 44 | 44 | 8 |
| 2012 | 1 | 60 | 60 | 18 |
| 2012 | 2 | 44 | 44 | 11 |
| 2013 | 1 | 60 | 60 | 20 |
| 2013 | 2 | 44 | 44 | 14 |

**Total: 312 questões em 6 exames/dias, todas com gabarito oficial, cobertura integral (60/60 e 44/44).**

As 8 questões que antes ficavam de fora foram recuperadas:

- 2011 dia 1: 4 (alternativas em diagrama) e 16 (equações).
- 2011 dia 2: 31 (foto do espetáculo + alternativas).
- 2012 dia 1: 1, 8, 20 e 21 (diagramas e fórmulas).
- 2013 dia 1: 46 (frações e figura da escada).

Equações e frações legíveis foram transcritas do PDF. Alternativas puramente visuais usam placeholders `[imagem A]`–`[imagem D]` e a questão inteira é servida como asset WebP. Questões com figura, mapa, charge ou tabela também recebem a imagem completa da questão. **88 questões têm imagem.**

Nenhum dado foi inventado. As áreas vêm dos cabeçalhos de seção do próprio PDF; quando ausentes, usa-se o intervalo do caderno como fallback. A revisão das 312 questões foi aprovada explicitamente pelo responsável em 2026-12-06.

## Extração, imagens e revisão

- `tools/pdf-ingest/extract_ufrn.py`: PyMuPDF, reconstrução por blocos/faixas (duas colunas no topo e largura total na base), remoção de rodapés e cortes de textos de apoio.
- `tools/pdf-ingest/recover_ufrn_gaps.py`: recupera as 8 questões com alternativas visuais/equações/frações, com correções curadas e recorte da questão.
- `tools/pdf-ingest/attach_ufrn_images.py`: anexa a imagem completa das questões que remetem a figura/mapa/charge/tabela.
- `tools/pdf-ingest/run_ufrn_all.ps1`: baixa um PDF por vez, extrai, valida, importa, recupera lacunas, anexa imagens e apaga PDF/gabarito/JSON.
- `tools/pdf-ingest/validate_ufrn.py`: confere 4 alternativas, gabarito, enunciado e cobertura por ano/dia.
- `tools/pdf-ingest/report_ufrn.py`: gera `reports/ufrn_cobertura.md`, `reports/ufrn_dia1.md` e `reports/ufrn_dia2.md`.
- `tools/pdf-ingest/report_ufrn_exams.py`: gera os relatórios por exame localmente; eles não são versionados.
- `tools/pdf-ingest/review_ufrn.py`: auditoria de qualidade em `reports/ufrn_revisao.md`.
- `tools/pdf-ingest/approve_ufrn_reviews.py`: aprova em massa as questões revisadas (`review_status = 'ok'`).
- `tools/pdf-ingest/publish_ufrn.py`: liga `institutions.publish = 1` de forma auditável, mantendo `license_status = 'incerto'`.
- Importador: `src/ufrn/import.ts` (`pnpm.cmd ufrn:import`), `source = 'ufrn'`, `external_id = ufrn:<ano>:<dia>:<numero>`, com suporte a assets. Importações novas entram como `review_status = 'revisar'` até aprovação.
- A API serve os assets locais em `/assets/*`; em produção, `PUBLIC_ASSET_BASE_URL` pode apontar para storage externo.
- O dia 1 de 2013 colide com a Fuvest no par `(ano, dia)`; a migration `0005_exams_year_day_source.sql` inclui `source` na chave única de `exams`.

## Decisão de escopo

- V1 concluída com os dias 1 e 2 de 2011–2013 (variante Inglês), agora com cobertura integral e revisão aprovada.
- Publicação autorizada explicitamente pelo responsável em 2026-12-06: `publish = 1`, `license_status` mantido como **incerto**. A decisão está registrada em `docs/LICENCAS.md`, `license_notes` e no script auditável `publish_ufrn.py`.
- UFRN dia 3 (discursivo) e anos 2002–2010 continuam fora desta versão. Os anos 2002–2007 não têm página `provas<ano>.php` acessível (404); 2008–2010 estão acessíveis, mas usam PDFs por combinação de disciplinas e ainda não foram processados.
