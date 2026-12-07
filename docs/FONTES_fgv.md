# Fontes oficiais — FGV (Vestibular Unificado)

## Páginas e condições

- Portal: `https://vestibular.fgv.br/`
- Página oficial de provas e gabaritos: `https://vestibular.fgv.br/provas-gabaritos`
- Recorte usado para Administração de Empresas (SP): `https://vestibular.fgv.br/provas-gabaritos?nid=48&field_formas_ingresso_target_id=1152`
- `robots.txt`: `https://vestibular.fgv.br/robots.txt`, lido em 2026-12-06. Não bloqueia as páginas de provas/gabaritos nem os arquivos em `/sites/default/files`.
- Licença: **INCERTO**. Não foi localizado termo oficial de reuso; o rodapé do site informa “© 2026 FGV. Todos os direitos reservados.”
- Estado no banco: `publish = 1` e `license_status = 'incerto'`. **Publicada na API em 2026-12-06 por autorização explícita do responsável**, que assumiu a responsabilidade pelo uso. A revisão das questões permanece pendente (`review_status = 'revisar'`), também por decisão explícita do responsável.
- A API expõe `GET /v1/exams/2027` e `GET /v1/exams/2027/questions?institution=fgv`; para 2026, que também tem ENEM, use `GET /v1/exams/2026?institution=fgv`. Anos com várias provas exigem `institution`, `source` ou `day`.
- Nenhum PDF de banca permanece em disco: cada arquivo é processado uma vez e apagado.

## Edição 2027.1 — prova objetiva

- Edição: **2027.1**, Turno 2, Prova Objetiva, Tipo 1 (`T2OBJ-T01`).
- ZIP oficial: `https://vestibular.fgv.br/sites/default/files/2026-10/materiais/rm-t01.zip`
- Conteúdo do ZIP: `T2OBJ-T01.pdf` a `T2OBJ-T04.pdf` (mesma prova em ordens diferentes) e `RM-T01.pdf` (redação + discursivas).
- PDF processado: `T2OBJ-T01.pdf`, **24 páginas**, 60 questões objetivas, 5 alternativas (A–E).
- SHA-256 do PDF: `cdaee937671df3833a2031a629d23c158197a3151637f0c2e69c7c5887dbd702`.
- Gabarito definitivo: `https://vestibular.fgv.br/sites/default/files/2026-11/materiais/vestibular-fgv-unificado-2027.1_gabarito_definitivo_prova18-10-26_0.pdf`
- SHA-256 do gabarito: `a221284858c1cd08adfb8a2cacfe2be05989c69e4e9665dbfe2e8f777abaa753`.
- Apenas a versão `T01` foi importada. As versões `T02`–`T04` são a mesma prova em ordens diferentes e seriam questões duplicadas.
- `RM-T01.pdf` é discursivo (redação + 8 questões de matemática) e não entra no modelo de múltipla escolha.

## Edição 2026.1 — prova objetiva

- Edição: **2026.1**, Turno 2, Prova Objetiva, Tipo 1 (`T2OBJ-T01`).
- ZIP oficial: `https://vestibular.fgv.br/sites/default/files/2025-12/materiais/dupla-ae_0.zip`
- Conteúdo do ZIP: `T2OBJ-T01.pdf` a `T2OBJ-T04.pdf` (mesma prova em ordens diferentes), materiais discursivos e o gabarito oficial.
- PDF processado: `T2OBJ-T01.pdf`, **24 páginas**, 60 questões objetivas, 5 alternativas (A–E).
- SHA-256 do PDF: `e1e011fdd9ebe7b8b845d98787d85b15ec8a47c1ed2ea2ca04845604fa01c3be`.
- Gabarito: incluído no ZIP oficial; **situação preliminar** (`Gabaritos Preliminares`). SHA-256: `7030bb047afb7c445e8efd0a3935ea47c1d120d477e9ca87da67dface09d3131`.
- Não foi localizada versão definitiva publicada na página oficial de provas e gabaritos; por isso o campo `answer_verified` permanece `1`, mas o relatório registra a natureza preliminar do gabarito.
- Apenas a versão `T01` foi importada; `T02`–`T04` são a mesma prova em ordens diferentes.

### Seções do caderno

| seção | questões | área normalizada | idioma |
|---|---|---|---|
| Matemática | 1–15 | `matematica` | — |
| Língua Portuguesa | 16–30 | `linguagens` | `portugues` |
| Inglês | 31–45 | `linguagens` | `ingles` |
| Ciências Humanas | 46–60 | `humanas` | — |

A seção **Inglês** começa na questão 31 (cabeçalho na página 11), não na 36. São 15 questões de português e 15 de inglês. Não há questões de espanhol neste caderno.

## Cobertura local (2026-12-06)

| ano | edição | questões | com gabarito | anuladas | com imagem | gabarito |
|---|---|---|---|---|---|---|
| 2027 | 2027.1 | 60 | 59 | 1 | 7 | definitivo |
| 2026 | 2026.1 | 60 | 60 | 0 | 6 | preliminar |

**Total: 120 questões em 2 edições; 119 gabaritos oficiais; 1 anulada; 13 questões com imagem.**

- 2027.1: sequência oficial `DCBACDEBD*BBEEBBDECDCAAACEEACBDEBEACCADBEABCDDAECCDCEEEDBBCA`; a questão 10 é anulada no gabarito definitivo e fica com `status = 'anulada'` e `answer = NULL`.
- 2026.1: sequência oficial `CBADDCBABBECEDAECADBDAAAAEBAAEBADCEDADBEBEACCEABEDBEAEBECDED`; não há questão anulada. O gabarito é preliminar.
- Cobertura integral: 1–60 em cada edição, sem lacunas de numeração.
- `review_status = 'revisar'` em todas as questões; a revisão manual ainda não foi aprovada. A publicação foi autorizada mesmo assim em 2026-12-06, por decisão explícita do responsável.
- No banco, `day = 1` representa a edição (2027.1 ou 2026.1), não um segundo dia de aplicação.

## Extração, imagens e validação

- `tools/pdf-ingest/extract_fgv.py`: PyMuPDF, leitura em duas colunas, remoção de cabeçalhos/rodapés, associação de textos de apoio (`Texto para as questões de X a Y`, `Texto para responder às próximas N questões`) e leitura do gabarito direto do ZIP (`--gabarito-zip`) ou de PDF separado.
- Transcrições curadas conferidas no PDF oficial:
  - 2027.1 — q5: símbolo de grau (`110°`, alternativas `10°`–`30°`) — o PDF usa “o” sobrescrito.
  - 2027.1 — q10: expoente `x²` — o PDF usa “2” sobrescrito.
  - 2027.1 — q12: fórmula com fração empilhada transcrita como `f_eco = f_emitida (340 + v_alvo)/(340 − v_alvo)` — a linearização do PDF perdia a barra da fração.
  - 2026.1 — q2 e q7: tabelas reconstruídas em markdown a partir do PDF.
  - 2026.1 — q6: expoentes `X²`, `Y²`, `Z²`.
  - 2026.1 — q13: fórmula `L = 10 · log10(I/I0)` e alternativas `10²`–`10⁶`.
  - 2026.1 — q15: modelo `P(t) = A · cos(2πt/12) + B`.
- `src/fgv/import.ts` (`pnpm.cmd fgv:import`): `source = 'fgv'`, `external_id = fgv:<ano>:<edição>:<número>`, `institutions.slug = 'fgv'`. Importações novas entram como `review_status = 'revisar'`.
- `tools/pdf-ingest/attach_fgv_images.py`: recorta a questão inteira em WebP quando há tirinha, foto, gráfico, mapa ou tabela. As imagens ficam em `data/assets` (gitignored) e são servidas em `/assets/*`.
- `tools/pdf-ingest/fgv_editions.json`: manifesto com fontes, hashes, sequências de gabarito, imagens esperadas e observações de cada edição.
- `tools/pdf-ingest/validate_fgv.py`: lê o manifesto e confere, por edição, 60 questões, 5 alternativas A–E, gabarito oficial, áreas, idiomas, imagens, documento fonte e estado de publicação.
- `tools/pdf-ingest/report_fgv.py`: lê o manifesto e gera `reports/fgv_2027_1.md`, `reports/fgv_2026_1.md` e `reports/fgv_cobertura.md`.
- `tools/pdf-ingest/publish_fgv.py`: liga `institutions.publish = 1` de forma auditável, mantendo `license_status = 'incerto'` e `review_status = 'revisar'`.

### Imagens anexadas

#### 2027.1

| questão | conteúdo | arquivo |
|---|---|---|
| 16 | tirinha de Caco Galhardo | `/assets/74/e7f64fcf4dc47d05c408f80a37f56fba0a82623855c2c753cf07d0e68ea9e2.webp` |
| 46 | publicação da conta `@thenews.cc` | `/assets/8a/b5f97857a23b1f0653b5aea049470750c0fe47d58223eff2aa3c4ac73721b8.webp` |
| 48 | foto de Maria da Penha | `/assets/56/20ce7548bb21d42585c67f0ebd3a053c9292380a8358c03c1c201c5f5172b3.webp` |
| 54 | duas fotografias da Praça dos Três Poderes | `/assets/9b/02251214bb7ec66cb9e973187abfd07d9c90631ba1fbd9c69391a53da15472.webp` |
| 57 | pirâmide demográfica do Japão | `/assets/7c/062e65d47c45be12a53d90d890c1568f7832e0fee286fbf2dc0d8f886a5478.webp` |
| 59 | dois gráficos da matriz energética da UE | `/assets/23/49fc2cfd94595bdc3744ef8829b95720d9b45f165cb98c2e1b294c327e0e41.webp` |
| 60 | mapa do Cinturão de Fogo do Pacífico | `/assets/30/098f94d2c4f7f0c9de347e559603120e789285ce2b98c76e7d89c2b282c4ea.webp` |

#### 2026.1

| questão | conteúdo | arquivo |
|---|---|---|
| 16 | tirinha de Bob Thaves (Frank & Ernest) | `/assets/27/6582116148ef033a59226b6e516a546c4522c6193eb6e54f6c20e455b72e8c.webp` |
| 47 | foto de Vladimir Putin e Xi Jinping | `/assets/7a/682fb28299eb88ef5155f5abdcc35352e6e593bfa32e98d627c7837039c139.webp` |
| 48 | obra de Maxwell Alexandre, série Pardo é Papel | `/assets/51/b31f895710a2ac5f2bac93b7259db39a1cd8fe2bf28cb4dbafbf3660c0ac46.webp` |
| 50 | pintura Coroação de uma rainha negra na festa de reis | `/assets/6a/ccdf180b91ea892c799f26c3eda84347343e2662a112fc439998a182d0298c.webp` |
| 52 | desenho da Inscrição da Gavia | `/assets/c1/f1a3a1fef5b596b7cf5022ab95c4a138a0675aa7cf314bd3c20d91b5f31e32.webp` |
| 53 | charge de Biganti sobre a sucessão de Médici | `/assets/3b/77a3ff4fe43db140f286d6dd5b7b9833766ca37f6b32fdc6239680a3e70f9b.webp` |

Os recortes incluem enunciado e alternativas para manter a questão autossuficiente. O texto de apoio é repetido no enunciado de cada questão do bloco.

## Riscos conhecidos

- Layout em duas colunas: textos de apoio podem continuar na página seguinte; o extrator associa por coluna e seção.
- Questões 46, 48, 54, 57, 59 e 60 (2027.1) e 16, 47, 48, 50, 52 e 53 (2026.1) dependem de informação visual; a imagem completa é parte essencial da questão.
- Não há revisão manual aprovada; `review_status = 'revisar'` em todas as questões, por decisão explícita do responsável ao autorizar a publicação.
- A licença é incerta; não há termo oficial de reuso localizado.
- O gabarito de 2026.1 é preliminar; não foi localizada versão definitiva publicada.
- O marcador da questão 16 de 2026.1 anuncia “quatro questões”, mas o texto também fundamenta a questão 21; o texto de apoio foi mantido para as cinco questões.

## Decisão de escopo

- V1 local concluída com as edições 2027.1 e 2026.1, versão `T01`, 120 questões, 119 gabaritos e 1 anulada.
- Publicação na API autorizada explicitamente pelo responsável em 2026-12-06: `publish = 1`, `license_status` mantido como **incerto**, `review_status = 'revisar'` mantido por decisão do responsável. A decisão está registrada em `license_notes` e no script auditável `publish_fgv.py`.
- Próximas edições/anos devem ser processados uma prova por vez, sempre a partir do ZIP oficial e usando apenas uma versão (`T01`) para evitar duplicatas.
