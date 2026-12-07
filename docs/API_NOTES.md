# Notas da Fonte A — API pública enem.dev

Lido em 2026-12-06. **Todo o código de ingestão deve se basear neste arquivo**, não em memória.
Nenhum código de produto foi escrito na Fase 0.

## O que foi lido (URLs reais)

| URL | Resultado |
|---|---|
| `https://docs.enem.dev` | Introdução: API pública, sem autenticação; dados "públicos e podem ser utilizados sem necessidade de atribuição de créditos, respeitando a licença GNU GPL-2.0". |
| `https://docs.enem.dev/llms.txt` | Índice com as páginas de endpoint e a entrada "OpenAPI Specs → v1: https://api.enem.dev/v1". |
| `https://docs.enem.dev/rate-limits.md` | Cabeçalhos `X-RateLimit-*`; limite documentado de **1 req/s** em endpoints sem cache, janela recalculada a cada 10 s; 429 ao exceder. |
| `https://docs.enem.dev/errors.md` | Erros `{ error: { code, message, docUrl } }`; códigos 400, 404, 422, 429, 500. |
| Páginas `api-reference/provas/*.md` e `api-reference/questões/*.md` | Specs OpenAPI 3.0.3 embutidas para os 4 endpoints. |
| `https://api.enem.dev/openapi.json` | **404**. |
| `https://api.enem.dev/v1/openapi.json` | **404**. |
| `https://docs.enem.dev/api-reference/openapi.json` | **404**. |
| `https://docs.enem.dev/openapi.json` | **404**. |
| `GET https://api.enem.dev/v1` | **200**: a spec real, no formato JSON, `openapi: 3.0.3`. É aqui que está o `/openapi.json` citado no prompt. |
| `https://enem.dev` | "Dados de 2700+ questões do ENEM, dos anos de 2009 a 2023"; não afiliada ao INEP/MEC; afirma que os dados são de domínio público conforme Art. 8º da Lei 9.610/1998. |
| `https://enem.dev/robots.txt` | `User-Agent: *` / `Allow: /` / `Sitemap: https://enem.dev/sitemap.xml`. |
| `https://raw.githubusercontent.com/yunger7/enem-api/main/README.md` | Confirma licença GNU GPL-2.0 do **código** deles. |
| `https://raw.githubusercontent.com/yunger7/enem-api/main/LICENSE` | Texto integral da GPL-2.0. (`LICENSE.md` linkado na docs deu 404.) |

## Endpoints e parâmetros ( conforme a spec real em `GET /v1`)

Base: `https://api.enem.dev/v1`. Sem autenticação. Somente GET.

| Endpoint | Parâmetros |
|---|---|
| `GET /exams` | nenhum |
| `GET /exams/{year}` | `year` (path, **string** na spec; ex.: `"2023"`) |
| `GET /exams/{year}/questions` | `year` (path, string), `limit` (query, int > 0, default **10**), `offset` (query, int ≥ 0, default 0), `language` (query, string; ex.: `ingles`) |
| `GET /exams/{year}/questions/{index}` | `year` (path, string), `index` (path, string; ex.: `"42"`), `language` (query, string) |

A spec declara `language` apenas como `string` (sem enum). Os valores observados na prática são `espanhol`, `ingles` e `null`; a lista de idiomas de cada prova vem em `languages[].value`.

### Formatos reais de resposta (exemplos colados de requisições reais)

`GET /exams` — array; item real:

```json
{
  "title": "ENEM 2023",
  "year": 2023,
  "disciplines": [
    { "label": "Ciências Humanas e suas Tecnologias", "value": "ciencias-humanas" },
    { "label": "Ciências da Natureza e suas Tecnologias", "value": "ciencias-natureza" },
    { "label": "Linguagens, Códigos e suas Tecnologias", "value": "linguagens" },
    { "label": "Matemática e suas Tecnologias", "value": "matematica" }
  ],
  "languages": [
    { "label": "Espanhol", "value": "espanhol" },
    { "label": "Inglês", "value": "ingles" }
  ]
}
```

Anos reais retornados: `2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009`.

`GET /exams/2023` — objeto; trecho real (183 itens em `questions`, aqui os 3 primeiros):

```json
{
  "title": "ENEM 2023",
  "year": 2023,
  "disciplines": [ { "label": "Ciências Humanas e suas Tecnologias", "value": "ciencias-humanas" } ],
  "languages": [ { "label": "Espanhol", "value": "espanhol" }, { "label": "Inglês", "value": "ingles" } ],
  "questions": [
    { "title": "Questão 1 - ENEM 2023", "index": 1, "discipline": "linguagens", "language": "espanhol" },
    { "title": "Questão 1 - ENEM 2023", "index": 1, "discipline": "linguagens", "language": "ingles" },
    { "title": "Questão 2 - ENEM 2023", "index": 2, "discipline": "linguagens", "language": "espanhol" }
  ]
}
```

`GET /exams/2023/questions?limit=50&offset=0` — envelope real `metadata` + `questions` (1 questão mostrada):

```json
{
  "metadata": { "limit": 50, "offset": 0, "total": 183, "hasMore": true },
  "questions": [
    {
      "title": "Questão 1 - ENEM 2023",
      "index": 1,
      "discipline": "linguagens",
      "language": "espanhol",
      "year": 2023,
      "context": "**TEXTO I**\n\n¿QUÉ ME PASA?:  \n¿PorQUE ME CUESTA TANTO ESTUDIAR? ...\n\n![](https://enem.dev/broken-image.svg)\n\nDisponível em: ... (adaptado)",
      "files": [],
      "correctAlternative": "A",
      "alternativesIntroduction": "O filme Como estrellas en la tierra aborda o tema da dislexia. Relacionando o cartaz do filme com a sinopse, constata-se que o(a)",
      "alternatives": [
        { "letter": "A", "text": "Olhar diferenciado para com o outro gera mudanças.", "file": null, "isCorrect": true },
        { "letter": "B", "text": "Estudante com dislexia apresenta um tom questionador.", "file": null, "isCorrect": false },
        { "letter": "C", "text": "Abordagem para lidar com a dislexia é pautada na disciplina.", "file": null, "isCorrect": false },
        { "letter": "D", "text": "Contato com os pais prejudica o acompanhamento da dislexia.", "file": null, "isCorrect": false },
        { "letter": "E", "text": "Mudança de interesses ocorre na transição da infância para a vida adulta.", "file": null, "isCorrect": false }
      ]
    }
  ]
}
```

(O `context` acima foi truncado com `...` apenas para esta nota; o JSON original foi lido do corpo real da resposta.)

`GET /exams/2023/questions/1?language=ingles` — objeto real **completo**:

```json
{
  "title": "Questão 1 - ENEM 2023",
  "index": 1,
  "discipline": "linguagens",
  "language": "ingles",
  "year": 2023,
  "context": "![](https://enem.dev/2023/questions/1-ingles/59a5b837-9914-48b0-a1b4-959562038c9a.png)",
  "files": [
    "https://enem.dev/2023/questions/1-ingles/59a5b837-9914-48b0-a1b4-959562038c9a.png"
  ],
  "correctAlternative": "B",
  "alternativesIntroduction": "Esse cartaz de campanha sugere que",
  "alternatives": [
    { "letter": "A", "text": "Os lixões precisam de ampliação.", "file": null, "isCorrect": false },
    { "letter": "B", "text": "O desperdício degrada o ambiente.", "file": null, "isCorrect": true },
    { "letter": "C", "text": "Os mercados doam alimentos perecíveis.", "file": null, "isCorrect": false },
    { "letter": "D", "text": "A desnutrição compromete o raciocínio.", "file": null, "isCorrect": false },
    { "letter": "E", "text": "As residências carecem de refrigeradores.", "file": null, "isCorrect": false }
  ]
}
```

Erros reais:

```
GET /exams/2023/questions?limit=200  -> 400
{"error":{"code":"bad_request","message":"Limit cannot be greater than 50","docUrl":"https://enem.dev/docs/errors#bad-request"}}

GET /exams/2024                       -> 404
{"error":{"code":"not_found","message":"No exam found for year 2024","docUrl":"https://enem.dev/docs/errors#not-found"}}
```

### Observações sobre os campos

- `context` é **Markdown**, não HTML: `**negrito**`, `\[...\]`, `![](url)`. A conversão para `statement_html` é nossa; o texto original não deve ser reescrito.
- `files` repete as URLs de imagem já presentes em `context`; algumas alternativas têm `file` próprio (exemplo da spec; no exemplo real acima, `null`).
- `title` é redundante (`Questão <index> - ENEM <year>`); `index` se repete entre idiomas (`1/espanhol` e `1/ingles` são questões diferentes, com gabaritos diferentes: A e B).
- `discipline` observado: `linguagens`, `ciencias-humanas`, `ciencias-natureza`, `matematica`. Nosso contrato usa `linguagens|humanas|natureza|matematica` → mapeamento explícito obrigatório.
- **Não há** `subject`, `topic`, `day`, `source`, `source_url` nem `answer_verified` na Fonte A. `subject`/`topic`/`day` ficarão `NULL`; a taxonomia da amostra enemhub serve só de inspiração de organização, nunca como dado copiado. O mecanismo de preenchimento posterior, caso exista uma fonte oficial por questão, está em `docs/CLASSIFICACOES.md`.
- Em 181 questões coletadas de 2023, todas tinham `correctAlternative` A–E, 5 alternativas A–E e exatamente 1 `isCorrect: true`. Questões anuladas/`answer = NULL` **não apareceram em 2023**; verificar os demais anos na Fase 2 antes de fixar `status = 'anulada'`.
- Questão 34 e questão 174 não existem na lista retornada para 2023 (índices 1..180 com essas duas ausências). Não inventar: registrar em relatório.

## Limites, paginação e cache (valores reais)

Cabeçalhos observados em todas as respostas 200 acima:

```
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 9   (8 na última requisição da sequência)
X-RateLimit-Reset: 10000
Retry-After: (ausente em 200)
Content-Type: application/json
Cache-Control: public, max-age=0, must-revalidate
ETag: (ausente)
```

- Documentação diz "1 requisição por segundo ... janela recalculada a cada 10 segundos". Os cabeçalhos reais indicam **10 requisições por janela de 10 s**. Usar o limite mais restritivo (1 req a cada 2 s) no cliente de ingestão, com backoff em 429.
- `limit` máximo real é **50**, embora a spec só diga `> 0` e default 10. Nosso limite máximo de API (100) é uma decisão nossa, sobre nosso banco, não sobre a fonte.

### Pagination instável na fonte (divergência crítica)

Quatro páginas de 50 (`offset=0/50/100/150`) retornaram, respectivamente, **49, 51, 51 e 30** itens = 181 no total, enquanto `metadata.total = 183`. Houve repetição nos limites (`index|language` duplicados em 50, 100 e 150) eíndices faltando (34 e 174). Ou seja: **não usar `offset` da fonte como base da ingestão**.

Plano de ingestão seguro: usar `GET /exams/{year}` como lista canônica de pares `(index, language)` e buscar cada questão com `GET /exams/{year}/questions/{index}?language=<valor>` (quando `language` for `null`, buscar sem o parâmetro). Um arquivo `.json.gz` por prova guarda o bruto agregado; checkpoint por questão garante retomada sem duplicar.

## Aspectos legais / dados

- Código da enem.dev: **GPL-2.0** (README + `LICENSE`). Nosso código será MIT; **não copiar código deles**, apenas consumir a API pública. Citar enem.dev em `DATA_SOURCES.md` e README.
- Site deles afirma que os dados são públicos/domínio público (Art. 8º, Lei 9.610/1998). **Não encontrei termos específicos sobre reuso/redistribuição das imagens** servidas em `enem.dev/...`: registrar como **"ponto a confirmar"** no README e manter `--dry-run` como padrão nos uploads (conforme prompt principal).
- `robots.txt` permite tudo (`Allow: /`), mas ainda assim usar User-Agent identificável e ≥ 2 s entre requisições.
- Fonte B (enemhubAPI): somente inspiração de formato/taxonomia; nada de texto deles entrará no repositório, em fixtures ou em testes.
- Fonte C (INEP): gabaritos oficiais para conferência; divergência → `answer_verified = false` e `reports/divergencias.md`, sem correção automática.

## Fonte C — gabaritos oficiais do INEP (descobertos na Fase 2)

Página oficial descoberta por um link real na área do ENEM: `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos`. O conteúdo das abas é carregado por JavaScript; a leitura foi feita no navegador real. URLs de gabaritos (lidas na página, **não inventadas**):

```
https://download.inep.gov.br/enem/provas_e_gabaritos/2023_GB_impresso_D1_CD{1,2,3,4,9,10}.pdf
https://download.inep.gov.br/enem/provas_e_gabaritos/2023_GB_impresso_D2_CD{5,6,7,8,11,12}.pdf
https://download.inep.gov.br/enem/provas_e_gabaritos/2022_GB_impresso_D1_CD{1,2,3,4,9,10}.pdf
https://download.inep.gov.br/enem/provas_e_gabaritos/2022_GB_impresso_D2_CD{5,6,7,8,11,12}.pdf
```

Particularidades verificadas nos PDFs reais:
- Gabaritos do **1º dia cobrem as questões 1–90**; os do **2º dia cobrem 91–180** (conferido em `2023_GB_impresso_D2_CD5.pdf`).
- PDFs trazem **inglês e espanhol em colunas separadas** nas questões 1–5 (2023 CD1: q1 inglês B / espanhol A — confere com a Fonte A).
- `2023_GB_impresso_D2_CD5.pdf` marca a questão **177 como "Anulado"**; a Fonte A traz `correctAlternative = A` para ela. Não vou alterar esse gabarito: registro divergência e marco `status = 'anulada'`.
- O extrator `pdfjs-dist` devolve números como `12 1` (para 121); o parser reagrupa esses casos.
- `curl.exe` e `fetch` do Node falham com `ECONNRESET` em `download.inep.gov.br`; `Invoke-WebRequest` do PowerShell funciona. O download é feito via PowerShell, um PDF por vez, e o arquivo é apagado imediatamente após a extração.

## Fonte A2 — questões 2024–2026 (PDFs oficiais do INEP)

A enem.dev não publica 2024, 2025 ou 2026 (`404` real para os três). Por decisão do usuário, esses anos foram acrescentados a partir dos PDFs oficiais do INEP, lidos na página `provas-e-gabaritos/<ano>`.

- Páginas: `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/2024`, `/2025`, `/2026`.
- Para cada ano/dia foram usadas as versões **"Leitor de tela (NVDA)"** (texto linearizado, uma questão por página) e os gabaritos do mesmo caderno:
  - 2024: D1 `2024_Dia_1_P1_LC_CH_Caderno_09_Laranja_NVDA.pdf` + `2024_GB_impresso_D1_CD9.pdf`; D2 `2024_Dia_2_P1_CN_MT_Caderno_11_Laranja_NVDA.pdf` + `2024_GB_impresso_D2_CD11.pdf`.
  - 2025: mesmo padrão com `Laranja` e `2025_GB_impresso_D1_CD9.pdf` / `2025_GB_impresso_D2_CD11.pdf`.
  - 2026: mesmo padrão com `Marrom` e `2026_GB_impresso_D1_CD9.pdf` / `2026_GB_impresso_D2_CD11.pdf`.
- Formatos reais encontrados: 2024 usa alternativas `a. ...`; 2025 usa `a) ...`; 2026 volta a `a. ...`. O parser aceita ambos.
- Seções de língua estrangeira usam **"opção inglês" (sem acento)** em 2024 e **"opção inglês/inglês" com acento em `inglês`** nos demais; o parser normaliza para `ingles`/`espanhol`.
- 1º dia: questões 1–45 linguagens, 46–90 humanas; 2º dia: 91–135 natureza, 136–180 matematica (conferido nos PDFs reais).
- Extração com `pdfplumber@0.11.11` em venv isolado (`tools/pdf-ingest/`), sem OCR. PDF baixado um por vez em `data/tmp` e apagado após a extração.
- Questões sem gabarito no PDF oficial são listadas em `reports/inep_2024_2026.md` para revisão; o gabarito nunca é inventado.

## Plano final proposto (Fases 1–5)

1. **Fase 1**: repo + pnpm/TS strict + ESLint/Prettier + Drizzle/better-sqlite3 + migrations + scripts (`typecheck`, `lint`, `test`, `db:migrate`, `clean:cache`, `du`). Schema conforme prompt, com `questions` usando chave única `(exam_id, index, language_canonical)` porque índice se repete entre idiomas; `language NULL` será normalizado para `''` na coluna de chave/índice (decisão a confirmar com a realidade dos dados na Fase 1).
2. **Fase 2**: cliente com 2 s entre requisições, retry/backoff, cache `.json.gz` por prova. Ingestão de 2023 e de mais um ano disponível — **2024 não existe na fonte (404)**; preciso de decisão do usuário sobre qual ano usar no lugar de 2024. Normalização Markdown → HTML sanitizado, validação (5 alternativas, 1 correta, `answer` bate), `reports/invalidas.md`, checkpoint, VACUUM, comparação com INEP.
3. **Fase 3**: pipeline de imagens em memória → sharp/WebP → hash → destino local (padrão) ou S3/R2/B2 via `.env`; `--confirm` para upload; falhas reportadas.
4. **Fase 4**: Hono + Zod, endpoints v1, OpenAPI 3.1 + `/docs`, FTS5, paginação/erros/rate limit/ETag/CORS, testes unitários, integração, contrato e idempotência.
5. **Fase 5**: demais anos (2009–2023), export estático normal + `.gz`, `STORAGE_REPORT.md`, READMEs pt-BR/en, `CONTRIBUTING.md`, `DATA_SOURCES.md`, CI, guia de deploy.
6. **Somente após Fase 4 aprovada**: adendo de vestibulares (Fuvest primeiro), começando por V0 (licenças e fontes oficiais).
