# Fontes de dados

O acervo público cobre **ENEM, Fuvest, UFRN, FGV e Unicamp**. Cada questão mantém a
procedência, o ano, a edição/dia, o idioma e o status de verificação do gabarito.
Nenhum texto, alternativa ou resposta é inventado: dúvidas ficam registradas em
relatórios e permanecem como pendência.

## Visão geral

| Fonte | Período | Provas/edições | Questões | Origem | Licença |
|---|---|---:|---:|---|---|
| enem.dev | 2009–2023 | 15 | 2.764 | API pública | Dados declarados públicos; código GPL-2.0 não reutilizado |
| INEP | 2024–2026 | 3 | 555 | PDFs oficiais | Gabaritos usados para conferência |
| Fuvest | 1977–2026 | 57 | 3.104 | PDFs oficiais | `license_status = 'incerto'`, publicação autorizada |
| UFRN/COMPERVE | 2011–2013 | 6 | 312 | PDFs oficiais | `license_status = 'incerto'`, publicação autorizada |
| FGV | 2021.1–2027.1 | 12 | 720 | PDFs oficiais | `license_status = 'incerto'`, publicação autorizada |
| Unicamp/Comvest | 2021–2027 | 7 | 504 | Espelho Brasil Escola | `license_status = 'incerto'`, publicação autorizada |

**Acervo público (2026-12-09):** **100 provas**, **7.959 questões**, **7.825 com
gabarito**, **38.979 alternativas**, **3.231 assets** e **3.219 WebP**. O filtro
`simulado=true` retorna **7.824 questões**. A Unicamp responde por 504 questões,
2.016 alternativas, 266 assets (178 questões com imagem) e 25 contextos
compartilhados; a publicação foi autorizada pelo responsável em 2026-12-09, com
`license_status = 'incerto'`.

## ENEM — 2009 a 2023 (enem.dev)

- API pública: `https://api.enem.dev/v1`, sem autenticação.
- Documentação: `https://docs.enem.dev`.
- Spec real: `GET https://api.enem.dev/v1` (OpenAPI 3.0.3).
- Anos disponíveis: **2009 a 2023**. `GET /exams/2024` responde 404.
- Código do projeto deles: **GPL-2.0** (`https://github.com/yunger7/enem-api`).
  **Não copiamos código**: apenas consumimos a API pública.
- O site declara que os dados são públicos/domínio público (Art. 8º da Lei
  9.610/1998). Detalhes e exemplos reais em [`docs/API_NOTES.md`](docs/API_NOTES.md).

A API entrega `discipline` (área), não `subject`/`topic`. A busca usa o enunciado
inteiro e normaliza acentos, caixa e dígitos subscritos.

## ENEM — 2024 a 2026 (INEP)

- Página oficial: `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos`.
- Foram usadas as versões **"Leitor de tela (NVDA)"** e os gabaritos do mesmo
  caderno.
- A extração usa `pdfplumber` em ambiente Python isolado; os PDFs são baixados um
  por vez e apagados após o processamento.
- Questões sem gabarito oficial são listadas em
  [`reports/inep_2024_2026.md`](reports/inep_2024_2026.md); o gabarito nunca é
  preenchido por palpite.
- Detalhes de formato, páginas e particularidades: [`docs/API_NOTES.md`](docs/API_NOTES.md).

## Fuvest — 1977 a 2026

- Acervo oficial: `https://www.fuvest.br/acervo/` e
  `https://www.fuvest.br/acervo-vestibular/`.
- Cobertura: **3.104 questões em 57 exames/dia**; **2.987 com gabarito
  verificado**, **3 anuladas** e **114 não anuladas sem chave oficial** (105 de
  1977 e 9 de 1985).
- OCR local (Tesseract 5.4, português) foi usado apenas quando a extração de texto
  falhou.
- A 1ª fase usa 5 alternativas. Anos sem gabarito publicado permanecem com
  `answer = NULL` e `review_status = 'revisar'`.
- Detalhes: [`docs/FONTES_fuvest.md`](docs/FONTES_fuvest.md) e
  [`reports/fuvest_cobertura.md`](reports/fuvest_cobertura.md).

## UFRN/COMPERVE — 2011 a 2013

- Acervo: `https://www.comperve.ufrn.br/conteudo/vest_anteriores.php`.
- Cobertura: **312 questões em 6 exames/dia** (2011–2013, dias 1 e 2, variante
  Inglês), todas com gabarito oficial.
- **88 questões com imagem** (figura, mapa, charge, tabela ou alternativa visual).
- `review_status = 'ok'` após revisão aprovada.
- Detalhes: [`docs/FONTES_ufrn.md`](docs/FONTES_ufrn.md) e
  [`reports/ufrn_cobertura.md`](reports/ufrn_cobertura.md).

## FGV — 2021.1 a 2027.1

- Portal: `https://vestibular.fgv.br/` e `https://vestibular.fgv.br/provas-gabaritos`.
- Cobertura: **720 questões em 12 edições**, **717 com gabarito oficial**, **3
  anuladas** (2027.1 q10; 2026.2 q19 e q53) e **78 com imagem**.
- Edições: 2027.1, 2026.2, 2026.1, 2025.2, 2025.1, 2024.2, 2024.1, 2023.2,
  2023.1, 2022.2, 2022.1 e 2021.1.
- **2026.1** usa gabarito preliminar; a banca não publicou versão definitiva.
  **2025.1** é escaneada e foi transcrita com OCR local.
- A revisão permanece pendente (`review_status = 'revisar'`).
- Detalhes: [`docs/FONTES_fgv.md`](docs/FONTES_fgv.md) e
  [`reports/fgv_cobertura.md`](reports/fgv_cobertura.md).

## Unicamp/Comvest — 2021 a 2027

- Portal oficial: `https://www.comvest.unicamp.br/` (`robots.txt` com
  `Disallow: /`).
- A 1ª fase foi obtida do espelho Brasil Escola; os pacotes de 2021–2027 estão em
  `data/tmp/unicamp/` (ignorado).
- Cobertura: **504 questões em 7 provas**, **2.016 alternativas**, **502 com
  gabarito oficial**, **2 anuladas** (2022 q42 e 2025 q53), **178 questões com
  imagem** e **266 assets** (52 alternativas visuais + 214 figuras/tabelas).
  Há ainda **25 contextos compartilhados**.
- Publicação autorizada pelo responsável em 2026-12-09: `publish = 1`,
  `license_status = 'incerto'` e `review_status = 'revisar'`.
- A 2ª fase (discursiva) não foi importada: o schema não guarda resposta esperada
  e os cadernos do dia 2 variam por área com a mesma numeração.
- Análise de licença: [`docs/LICENCAS.md`](docs/LICENCAS.md).

## Bancas não publicadas

UERJ, Unesp, UFRGS, UFMG, UFPR e Albert Einstein foram avaliadas, mas não têm
dados no acervo. Os portais oficiais bloqueiam crawling, respondem 403/timeout ou
não têm `robots.txt` legível. Fontes terceiras sem licença aberta não foram
incorporadas. Resumo e critérios de retomada:
[`docs/FONTES_nao_publicadas.md`](docs/FONTES_nao_publicadas.md).

## Imagens

As imagens vêm das fontes oficiais ou dos PDFs das bancas. O reuso de imagens é
um **ponto a confirmar**: não há termo específico que autorize explicitamente a
redistribuição em todos os casos. Por isso o pipeline roda em `--dry-run` por
padrão; use `pnpm.cmd images:confirm` somente após confirmar os termos.

Os WebP finais ficam em `data/assets/` e são versionados. A auditoria
`pnpm.cmd audit:assets` confere referências do banco/HTML contra os arquivos
locais.

## Classificação por questão

As fontes usadas não publicam `subject`/`topic` por questão. Esses campos
permanecem `NULL` e `/v1/subjects` retorna `[]`. O mecanismo para aplicar um
mapping oficial explícito está em
[`docs/CLASSIFICACOES.md`](docs/CLASSIFICACOES.md).

## Licenças

| Item | Licença |
|---|---|
| Código deste repositório | MIT ([`LICENSE`](LICENSE)) |
| Código da enem.dev | GPL-2.0; não reutilizado |
| Dados do ENEM | Conforme a declaração pública da enem.dev; imagens a confirmar |
| Fuvest, UFRN, FGV e Unicamp | `license_status = 'incerto'`; publicação autorizada pelo responsável |

A análise completa, com URLs, `robots.txt` e decisões, está em
[`docs/LICENCAS.md`](docs/LICENCAS.md).

## Reprodutibilidade

- `pnpm.cmd ingest` — ENEM 2009–2023 via enem.dev.
- `pnpm.cmd import:inep` — ENEM 2024–2026 via PDFs oficiais.
- `pnpm.cmd fuvest:import`, `pnpm.cmd fgv:import`, `pnpm.cmd ufrn:import` e
  `pnpm.cmd unicamp:import` — importadores das bancas. A Unicamp exige os
  payloads de `data/tmp/unicamp/` (ignorado) e a publicação é registrada por
  `python tools/pdf-ingest/publish_unicamp.py --confirm`.
- `pnpm.cmd reports:rebuild` — relatórios consolidados.
- `pnpm.cmd audit:assets` e `pnpm.cmd export:static` — validação antes de
  publicar.

Os PDFs de trabalho ficam em `data/tmp/` (ignorado) e são apagados após o
processamento. Nenhum PDF de banca é versionado.
