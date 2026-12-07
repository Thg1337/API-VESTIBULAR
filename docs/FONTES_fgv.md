# Fontes oficiais — FGV (Vestibular Unificado)

## Páginas e condições

- Portal: `https://vestibular.fgv.br/`
- Página oficial de provas e gabaritos: `https://vestibular.fgv.br/provas-gabaritos`
- Recorte usado para Administração de Empresas (SP): `https://vestibular.fgv.br/provas-gabaritos?nid=48&field_formas_ingresso_target_id=1152`
- `robots.txt`: `https://vestibular.fgv.br/robots.txt`, lido em 2026-12-06. Não bloqueia as páginas de provas/gabaritos nem os arquivos em `/sites/default/files`.
- Licença: **INCERTO**. Não foi localizado termo oficial de reuso; o rodapé do site informa “© 2026 FGV. Todos os direitos reservados.”
- Estado no banco: `publish = 1` e `license_status = 'incerto'`. **Publicada na API em 2026-12-06 por autorização explícita do responsável**, que assumiu a responsabilidade pelo uso. A revisão das questões permanece pendente (`review_status = 'revisar'`), também por decisão explícita do responsável.
- A API expõe `GET /v1/exams/2027` e `GET /v1/exams/2027/questions?institution=fgv`. Anos com várias provas exigem `institution`, `source` ou `day`.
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

### Seções do caderno

| seção | questões | área normalizada | idioma |
|---|---|---|---|
| Matemática | 1–15 | `matematica` | — |
| Língua Portuguesa | 16–30 | `linguagens` | `portugues` |
| Inglês | 31–45 | `linguagens` | `ingles` |
| Ciências Humanas | 46–60 | `humanas` | — |

A seção **Inglês** começa na questão 31 (cabeçalho na página 11), não na 36. São 15 questões de português e 15 de inglês. Não há questões de espanhol neste caderno.

## Cobertura local (2026-12-06)

| ano | edição | questões | com gabarito | anuladas | com imagem |
|---|---|---|---|---|---|
| 2027 | 2027.1 | 60 | 59 | 1 | 7 |

**Total: 60 questões em 1 edição; 59 gabaritos oficiais; questão 10 anulada (`*`); 7 questões com imagem.**

- A sequência oficial de respostas é `DCBACDEBD*BBEEBBDECDCAAACEEACBDEBEACCADBEABCDDAECCDCEEEDBBCA`.
- A questão 10 é anulada no gabarito definitivo; fica com `status = 'anulada'` e `answer = NULL`.
- Cobertura integral: 1–60, sem lacunas de numeração.
- `review_status = 'revisar'` em todas as questões; a revisão manual ainda não foi aprovada. A publicação foi autorizada mesmo assim em 2026-12-06, por decisão explícita do responsável.
- No banco, `day = 1` representa a edição **2027.1** (prova única objetiva), não um segundo dia de aplicação.

## Extração, imagens e validação

- `tools/pdf-ingest/extract_fgv.py`: PyMuPDF, leitura em duas colunas, remoção de cabeçalhos/rodapés, associação de textos de apoio (`Texto para as questões de X a Y`, `Texto para as próximas N questões`) por coluna/seção.
- Transcrições curadas conferidas no PDF oficial:
  - q5: símbolo de grau (`110°`, alternativas `10°`–`30°`) — o PDF usa “o” sobrescrito.
  - q10: expoente `x²` — o PDF usa “2” sobrescrito.
  - q12: fórmula com fração empilhada transcrita como `f_eco = f_emitida (340 + v_alvo)/(340 − v_alvo)` — a linearização do PDF perdia a barra da fração.
- `src/fgv/import.ts` (`pnpm.cmd fgv:import`): `source = 'fgv'`, `external_id = fgv:<ano>:<edição>:<número>`, `institutions.slug = 'fgv'`. Importações novas entram como `review_status = 'revisar'`.
- `tools/pdf-ingest/attach_fgv_images.py`: recorta a questão inteira em WebP quando há tirinha, foto, gráfico, mapa ou tabela. As imagens ficam em `data/assets` (gitignored) e são servidas em `/assets/*`.
- `tools/pdf-ingest/validate_fgv.py`: confere 60 questões, 5 alternativas A–E, gabarito oficial, áreas, idiomas, imagens e estado de publicação.
- `tools/pdf-ingest/report_fgv.py`: gera `reports/fgv_2027_1.md` e `reports/fgv_cobertura.md`.
- `tools/pdf-ingest/publish_fgv.py`: liga `institutions.publish = 1` de forma auditável, mantendo `license_status = 'incerto'` e `review_status = 'revisar'`.

### Imagens anexadas

| questão | conteúdo | arquivo |
|---|---|---|
| 16 | tirinha de Caco Galhardo | `/assets/74/e7f64fcf4dc47d05c408f80a37f56fba0a82623855c2c753cf07d0e68ea9e2.webp` |
| 46 | publicação da conta `@thenews.cc` | `/assets/8a/b5f97857a23b1f0653b5aea049470750c0fe47d58223eff2aa3c4ac73721b8.webp` |
| 48 | foto de Maria da Penha | `/assets/56/20ce7548bb21d42585c67f0ebd3a053c9292380a8358c03c1c201c5f5172b3.webp` |
| 54 | duas fotografias da Praça dos Três Poderes | `/assets/9b/02251214bb7ec66cb9e973187abfd07d9c90631ba1fbd9c69391a53da15472.webp` |
| 57 | pirâmide demográfica do Japão | `/assets/7c/062e65d47c45be12a53d90d890c1568f7832e0fee286fbf2dc0d8f886a5478.webp` |
| 59 | dois gráficos da matriz energética da UE | `/assets/23/49fc2cfd94595bdc3744ef8829b95720d9b45f165cb98c2e1b294c327e0e41.webp` |
| 60 | mapa do Cinturão de Fogo do Pacífico | `/assets/30/098f94d2c4f7f0c9de347e559603120e789285ce2b98c76e7d89c2b282c4ea.webp` |

Os recortes incluem enunciado e alternativas para manter a questão autossuficiente. O texto de apoio é repetido no enunciado de cada questão do bloco.

## Riscos conhecidos

- Layout em duas colunas: textos de apoio podem continuar na página seguinte; o extrator associa por coluna e seção.
- Questões 46, 48, 54, 57, 59 e 60 dependem de informação visual; a imagem completa é parte essencial da questão.
- Não há revisão manual aprovada; `review_status = 'revisar'` em todas as questões, por decisão explícita do responsável ao autorizar a publicação.
- A licença é incerta; não há termo oficial de reuso localizado.

## Decisão de escopo

- V1 local concluída com a edição 2027.1, versão `T01`, 60 questões, 59 gabaritos e 1 anulada.
- Publicação na API autorizada explicitamente pelo responsável em 2026-12-06: `publish = 1`, `license_status` mantido como **incerto**, `review_status = 'revisar'` mantido por decisão do responsável. A decisão está registrada em `license_notes` e no script auditável `publish_fgv.py`.
- Próximas edições/anos devem ser processados uma prova por vez, sempre a partir do ZIP oficial e usando apenas uma versão (`T01`) para evitar duplicatas.
