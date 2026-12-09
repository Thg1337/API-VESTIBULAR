# API-VESTIBULAR aberta

API REST **pública, somente leitura e sem chave**, com **93 provas e 7.400 questões** de **ENEM, Fuvest, UFRN e FGV**: enunciado, alternativas, gabarito, área, ano e imagens. Os dados são reproduzíveis por scripts abertos.

> [Leia em English](README.en.md) · [Guia de integração](docs/INTEGRACAO.md) · [Fontes e licenças](DATA_SOURCES.md) · [Notas da API](docs/API_NOTES.md) · [Pesquisa de extração de PDF](docs/PESQUISA_EXTRACAO.md) · [Memória de trabalho](docs/PROGRESS.md)

## Comece pelo acervo publicado

O GitHub Pages serve o catálogo, os JSONs de cada prova, o índice de busca e o cliente ES module. Não precisa de servidor, chave ou build:

```js
import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

const api = createClient();

// 1. localize uma prova no catálogo
const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
if (!exam) throw new Error('Prova não encontrada');

// 2. carregue as questões completas (enunciado, alternativas, gabarito e assets)
const questions = await api.getQuestions(exam.id);

// 3. busque no enunciado inteiro, sem exigir acento e com filtros
const results = await api.search('fotossíntese', {
  area: 'natureza',
  limit: 10,
});

// 4. busque uma questão pelo id e resolva a URL da imagem contra a base do Pages
const first = results.data[0];
if (first) {
  const question = await api.getQuestion(first.id);
  const image = question.assets[0] ? api.imageUrl(question.assets[0].url) : null;
  console.log(question.number, question.answer, image);
}

console.log(exam.id, questions.length, results.total);
```

O mesmo módulo funciona em uma página comum:

```html
<script type="module">
  import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';
  const api = createClient();
  const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
  console.log(await api.getQuestions(exam.id));
</script>
```

### URLs do Pages

**Base:** `https://thg1337.github.io/API-VESTIBULAR/`

| URL | Conteúdo |
|---|---|
| `api-client.js` | Cliente ES module sem dependências (cache, busca e resolução de imagens). |
| `index.json` | Catálogo das 93 provas, totais e nomes dos arquivos. |
| Campo `searchIndex` do catálogo | Índice v3 compacto com metadados, prévia e ocorrências no enunciado inteiro. |
| Campo `questionMap` do catálogo | Mapa que associa cada questão à sua prova. |
| Campo `exams[].json` do catálogo | Prova completa com questões, alternativas, gabarito e assets. |
| `assets/...` | Imagens WebP. Resolva sempre contra a base do acervo, nunca contra a página que consome o JSON. |

Todos os JSONs têm uma versão `.gz`. O índice, o mapa e as provas têm nomes com hash do conteúdo. Resolva esses caminhos a partir de uma única leitura de `index.json`. O Pages responde com `Access-Control-Allow-Origin: *`.

### Detalhes que evitam erros de integração

- A busca na REST e no Pages trata `fotossíntese`, `fotossintese` e `FOTOSSINTESE` como equivalentes. Números subscritos são convertidos para dígitos comuns, então `H₂CO₃` e `H2CO3` também são equivalentes.
- A busca cobre o enunciado **inteiro**, inclusive termos depois dos primeiros 180 caracteres, e exige **token inteiro**: `energia` não casa com `energias` nem com `bioenergia`.
- Hífens e pontuação separam tokens. `COVID-19` exige os tokens `covid` e `19`.
- Use `limit` inteiro entre 1 e 100 (padrão 20) e `offset` inteiro a partir de 0 (padrão 0). No Pages, `search('')` lista o acervo. Na REST, use a rota de listagem da prova para navegar sem consulta textual.
- Filtros explícitos (`institution`, `source`, `year`, `day`, `area`, `language`, `simulado` etc.) são comparações exatas em AND com o texto; o texto nunca é ampliado por metadados.
- `simulado: true` inclui alternativas cuja imagem está em `assets[]` com `alternativeLetter` e exclui questões anuladas, sem gabarito verificado ou com alternativa vazia sem imagem. O export atual tem **7.236 questões** nesse filtro; `simulado: false` é o complemento.
- Para exibir `statementHtml`, use `api.resolveHtml(question.statementHtml)` antes de inserir no DOM. Para uma imagem isolada, use `api.imageUrl(asset.url)`.
- `hasImage` pode ser `true` mesmo com `assets: []` quando a imagem está inline no HTML; não use `assets.length` como substituto.
- Se uma chamada falhar por rede ou HTTP 503, a próxima tentativa funciona sem chamar `refresh()`; respostas bem-sucedidas continuam em cache.

Guia completo, incluindo imagens de alternativas e paginação: [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md).

## Rodar a API REST e o Swagger localmente

```powershell
pnpm.cmd install
pnpm.cmd db:migrate   # opcional: o banco populado já vem no repositório
pnpm.cmd start        # http://localhost:3000
```

- API: `http://localhost:3000/v1/health`
- Swagger UI: `http://localhost:3000/docs`
- OpenAPI 3.1: `http://localhost:3000/openapi.json`

Exemplos:

```powershell
curl.exe "http://localhost:3000/v1/exams?institution=fuvest&year=2026"
curl.exe "http://localhost:3000/v1/exams/id/181/questions?simulado=true&limit=5"
curl.exe "http://localhost:3000/v1/search?q=COVID-19&year=2021&area=natureza"
curl.exe "http://localhost:3000/v1/exams/2026/questions?examId=181&limit=5"
```

## O que existe hoje

- Banco SQLite populado (`data/enem.db`, versionado no repositório) com FTS5, WAL e `foreign_keys = ON`.
- Anos **2009–2023** via enem.dev e **2024–2026** via PDFs oficiais do INEP (18 provas).
- Ingestão retomável da enem.dev com cache `.json.gz` por prova, rate limit, retry e verificação contra gabaritos oficiais do INEP.
- API Hono com OpenAPI **3.1**, `/docs`, Zod, paginação, erros padronizados, CORS, ETag/Cache-Control e rate limit por IP.
- Export estático em `dist-static/` (um JSON + `.gz` por prova, índice e imagens).
- Pipeline de imagens em memória (WebP via sharp), com `--dry-run` por padrão; as imagens finais ficam versionadas em `data/assets`.

## Requisitos e desvio documentado

O projeto pede Node 20, mas a máquina de desenvolvimento tem **Node v24.22.3** (decisão do usuário, registrada em `docs/PROGRESS.md`). Use `pnpm@12.26.0`. No PowerShell, chame `pnpm.cmd` (o `pnpm.ps1` é bloqueado pela política de execução).

O projeto pode ser clonado em qualquer diretório; o banco populado e as imagens já vêm no repositório.

## Ingestão e manutenção

```powershell
pnpm.cmd install
pnpm.cmd db:migrate
pnpm.cmd ingest                 # anos 2009–2023 via enem.dev (usa cache)
pnpm.cmd import:inep            # anos 2024–2026 via PDFs oficiais do INEP
pnpm.cmd dev                    # http://localhost:3000
```

Outros comandos:

| Comando | Função |
|---|---|
| `pnpm.cmd test` | Vitest (unitários, integração, contrato OpenAPI, idempotência) |
| `pnpm.cmd typecheck` | TypeScript strict |
| `pnpm.cmd lint` | ESLint |
| `pnpm.cmd backfill:alternatives` | completa alternativas do ENEM/INEP a partir do cache local |
| `pnpm.cmd backfill:classifications` | aplica `subject`/`topic` de um mapping oficial explícito, sem sobrescrever valores |
| `pnpm.cmd images` | dry-run: conta imagens e bytes WebP, sem gravar |
| `pnpm.cmd images:confirm` | converte/envia imagens e reescreve `<img>` no banco |
| `pnpm.cmd export:static` | gera `dist-static/` com um JSON/.gz por prova, `index.json` e imagens |
| `pnpm.cmd audit:assets` | confere referências do banco/HTML contra os WebP locais |
| `pnpm.cmd clean:cache` | apaga `data/cache/*.json.gz` |
| `pnpm.cmd space` | mede espaço com GNU `du` |

Para ingerir outros anos: `INGEST_YEARS=2021,2020,... pnpm.cmd ingest`. Use `ENEM_DELAY_MS` (padrão `2000`) para controlar o intervalo entre requisições.

## Endpoints (v1)

- `GET /v1/exams?institution=&source=&year=&area=&limit=&offset=`
- `GET /v1/exams/:year?examId=&institution=&source=&day=`
- `GET /v1/exams/id/:id`
- `GET /v1/exams/:year/questions?examId=&institution=&source=&day=&area=&subject=&topic=&language=&simulado=&limit=&offset=`
- `GET /v1/exams/id/:id/questions?...` (o id do caminho é a autoridade da prova; filtros de seleção incompatíveis retornam **400**)
- `GET /v1/questions/:id`
- `GET /v1/questions/random?area=&subject=&topic=&year=&institution=&source=&day=&simulado=`
- `GET /v1/subjects`
- `GET /v1/search?q=&institution=&year=&area=&source=&day=&simulado=&limit=&offset=`
- `GET /v1/health`
- `GET /openapi.json` e `GET /docs`

### Seleção de prova por ano

`GET /v1/exams/:year` e `GET /v1/exams/:year/questions` usam a mesma regra:

1. **Sem filtros:** se o ano tem uma prova com `day = null` (ENEM/INEP), ela é
   retornada com **200**. Senão, se o ano tem exatamente uma prova publicada,
   ela é retornada com **200**. Senão, a resposta é **404** `not_found`.
2. **Com `examId`, `institution`, `source` e/ou `day`:** a resposta é **200** com a
   primeira prova que satisfaz todos os filtros, ordenada por `id`. `examId`
   identifica a prova exata, mas precisa pertencer ao ano da rota. Se nenhuma
   corresponder, a resposta é **404**. Se mais de uma corresponder, vence a de
   **menor `id`**; use `day` para fixar a edição desejada.

Para selecionar somente pelo id, sem depender do ano, use `GET /v1/exams/id/:id`
e `GET /v1/exams/id/:id/questions`.

O desempate é por `id`, não por dia. Em 2011, por exemplo,
`?institution=ufrn` sem `day` retorna o dia 2 (id 117); para o dia 1 use
`&day=1` (id 121). Anos sem `day = null` e com duas ou mais provas também
retornam **404** sem filtro; informe `institution`/`source` e, se necessário,
`day`.

### Seleção de prova por id

Em `GET /v1/exams/id/:id/questions`, o `id` do caminho é a autoridade da prova.
Os filtros de seleção `examId`, `source`, `day` e `institution` não são
sobrescritos: eles só são aceitos quando descrevem a mesma prova.

- `examId` precisa ser igual ao id do caminho.
- `source` precisa ser igual ao `source` da prova.
- `day` precisa ser igual ao `day` da prova; provas com `day = null`
  (ENEM/INEP) não aceitam `day`.
- `institution` precisa ser igual ao slug da instituição da prova (`fuvest`,
  `fgv` ou `ufrn`). O ENEM/INEP não tem instituição cadastrada
  (`institution_id` é `NULL`), então selecione essas provas por `source=inep`;
  `institution=inep` é inválido.

Em conflito, a resposta é **400** com
`{ "error": { "code": "conflicting_filters", "message": "..." } }`. Filtros
compatíveis são aceitos, e os filtros de questão (`area`, `subject`, `topic`,
`language`, `phase`, `questionType`, `simulado`) e a paginação continuam
valendo dentro da prova. A rota por ano (`/v1/exams/:year/questions`) mantém a
regra de seleção descrita acima.

Exemplos executados localmente:

```powershell
# 2026 tem ENEM/INEP (day = null), Fuvest e FGV; sem filtro vence o ENEM/INEP
curl.exe http://localhost:3000/v1/exams/2026
# {"id":20,"year":2026,"day":null,"source":"inep",...}

# A rota de questões seleciona a mesma prova
curl.exe "http://localhost:3000/v1/exams/2026/questions?limit=1"
# primeira questão: examId = 20, externalId = inep:2026:1:espanhol

# FGV 2026.2: institution + source + day identificam a edição
curl.exe "http://localhost:3000/v1/exams/2026?institution=fgv&source=fgv&day=2"
# {"id":181,"year":2026,"day":2,"source":"fgv",...}

# 2011 também tem ENEM (day = null), mesmo com Fuvest e UFRN no mesmo ano
curl.exe http://localhost:3000/v1/exams/2011
# {"id":15,"year":2011,"day":null,"source":"enem.dev",...}

# UFRN 2011, dia 1
curl.exe "http://localhost:3000/v1/exams/2011?institution=ufrn&source=ufrn&day=1"
# {"id":121,"year":2011,"day":1,"source":"ufrn",...}

# Filtro que corresponde a mais de uma edição: menor id vence (dia 2, id 117)
curl.exe "http://localhost:3000/v1/exams/2011?institution=ufrn"
# {"id":117,"year":2011,"day":2,"source":"ufrn",...}

# Seleção por id exato, sem depender do ano na URL
curl.exe "http://localhost:3000/v1/exams/id/181"
curl.exe "http://localhost:3000/v1/exams/id/181/questions?limit=1"

# Filtros de seleção precisam ser compatíveis com a prova do caminho
curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=fgv&day=2&institution=fgv&limit=1"
# 200: source, day e institution descrevem a mesma prova (FGV 2026.2)

curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=inep"
# 400 {"error":{"code":"conflicting_filters","message":"..."}}

# ENEM/INEP não tem instituição: selecione por source=inep
curl.exe "http://localhost:3000/v1/exams/id/20/questions?source=inep&limit=1"
# 200

curl.exe "http://localhost:3000/v1/exams/id/20/questions?institution=inep"
# 400 conflicting_filters

# A mesma prova pela rota por ano (examId precisa pertencer ao ano)
curl.exe "http://localhost:3000/v1/exams/2026/questions?examId=181&limit=1"

# Catálogo por banca, ano e área
curl.exe "http://localhost:3000/v1/exams?institution=fuvest&year=2026"
curl.exe "http://localhost:3000/v1/exams?area=matematica"

# Busca tolerante a acento e com filtros; COVID-19 não retorna 400
curl.exe "http://localhost:3000/v1/search?q=fotossintese&area=natureza"
curl.exe "http://localhost:3000/v1/search?q=COVID-19&year=2021"

# Simulados: múltipla escolha, gabarito verificado e alternativas utilizáveis
curl.exe "http://localhost:3000/v1/exams/id/181/questions?simulado=true&limit=5"
curl.exe "http://localhost:3000/v1/search?q=energia&simulado=true"
```

O filtro `simulado=true` não altera o acervo: sem ele, todas as questões
continuam disponíveis para navegação. Alternativas cuja imagem está em
`assets[]` com `alternativeLetter` contam como utilizáveis; questões anuladas,
sem gabarito verificado ou com alternativa vazia sem imagem ficam de fora.

`source` aceita `enem.dev`, `inep`, `fuvest`, `fgv` e `ufrn`; `institution` usa
o slug (`fgv`, `ufrn`, `fuvest`). O ENEM/INEP tem `institution_id = NULL`, então
use `source=inep` — `institution=inep` não existe. `day` é o dia/edição; o ENEM
usa `day = null`. Na rota por ano, filtros que não correspondem a nenhuma prova
retornam **404**. Na rota por id, filtros de seleção incompatíveis com a prova
do caminho retornam **400** `conflicting_filters`. Parâmetros inválidos
retornam **400**.

Paginação: `limit` padrão 20, máximo 100; resposta `{ data, pagination: { total, limit, offset } }`.
Erros: `{ "error": { "code", "message" } }` com 400/404/429/500.

### Disciplina e tópico

As fontes usadas não publicam `subject`/`topic` por questão, então esses campos
permanecem `NULL` e `GET /v1/subjects` retorna `200 []`. A análise por fonte, o
mecanismo de preenchimento por mapping explícito e as limitações estão em
[`docs/CLASSIFICACOES.md`](docs/CLASSIFICACOES.md). Para simular um mapping:
`pnpm.cmd backfill:classifications -- --dry-run`.

## Integração rápida (acervo estático)

O GitHub Pages publica um cliente ES module e um índice de busca para integrar sem servidor:

```js
import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

const api = createClient();
const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
const questions = await api.getQuestions(exam.id);
const results = await api.search('fotossíntese', { area: 'natureza', limit: 10 });
```

O Pages responde com `Access-Control-Allow-Origin: *`. Leia `index.json` para localizar o índice de busca, o mapa de questões e os arquivos das provas da mesma revisão. O cliente está em `api-client.js`. Guia completo em [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md).

Exemplo real:

```powershell
curl.exe http://localhost:3000/v1/health
# {"status":"ok","exams":93,"questions":7244}
```

## Configuração de imagens

Variáveis em `.env` (veja `.env.example`; **nunca commite valores reais**):

- `STORAGE_DRIVER=local` (padrão) ou `s3`
- `LOCAL_ASSETS_DIR=data/assets`, `PUBLIC_ASSET_BASE_URL=/assets`
- Para R2/B2: `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`

## Situação legal

Código MIT. Dados da enem.dev conforme a declaração deles (domínio público, Art. 8º da Lei 9.610); **não copiamos o código GPL-2.0 deles**. A amostra do enemhubAPI serviu apenas de inspiração de formato — nenhum texto dela entrou no repositório. Gabaritos oficiais do INEP são usados só para conferência. **Reuso de imagens: ponto a confirmar** — por isso `--dry-run` é o padrão. Detalhes em `DATA_SOURCES.md`.

## DAO / bancas de vestibular

O ENEM é a base pública (18 provas/3.285 questões). A Fuvest foi implementada e publicada em 2026-12-06 por decisão explícita do responsável, que assumiu a responsabilidade pelo uso: **3.049 questões em 57 exames/dias, 3 anuladas e 2.932 com gabarito verificado**, `license_status = 'incerto'`. Detalhes em `docs/LICENCAS.md` e `reports/fuvest_cobertura.md`.

A UFRN (COMPERVE) foi implementada e **publicada em 2026-12-06** pela mesma autorização explícita do responsável: **312 questões em 6 exames/dias** (2011–2013, dias 1 e 2, variante Inglês), todas com gabarito oficial, `publish = 1`, `license_status = 'incerto'`. A cobertura agora é integral (60/60 e 44/44 por ano), com **84 questões com imagem** e revisão aprovada. Detalhes em `docs/FONTES_ufrn.md` e `reports/ufrn_cobertura.md`.

A FGV (Vestibular Unificado) foi implementada e **publicada em 2026-12-06** pela mesma autorização explícita do responsável: **720 questões em 12 edições** (2027.1, 2026.2, 2026.1, 2025.2, 2025.1, 2024.2, 2024.1, 2023.2, 2023.1, 2022.2, 2022.1 e 2021.1), **717 com gabarito oficial**, **3 anuladas** (2027.1, questão 10; 2026.2, questões 19 e 53) e **77 com imagem**, `publish = 1`, `license_status = 'incerto'`. O gabarito de 2026.1 é preliminar; a banca não publicou versão definitiva (confirmado pelo responsável em 2026-12-07). A edição 2025.1 é escaneada e foi transcrita com OCR local e conferência visual. As edições 2021.1 a 2024.1 usam layouts antigos sem numeração de questões; as alternativas podem ser quadrados Wingdings, linhas sem letra ou A–E em BoldCond, e fórmulas/frações podem perder parte da estrutura. A edição 2023.1 também cobre Direito e Administração Pública, pois usa o mesmo caderno objetivo (hashes idênticos). 2019.1 e 2024.1 Período 3 não têm prova objetiva completa no pacote oficial. As imagens de passagem de 2026.2 (q35, q36, q38 e q44) foram recuperadas do PDF oficial em 2026-12-07. A revisão permanece pendente (`review_status = 'revisar'`) por decisão explícita do responsável. Detalhes em `docs/FONTES_fgv.md` e `reports/fgv_cobertura.md`.

A API pública passa a ter **93 provas/7.400 questões** (ENEM + Fuvest + UFRN + FGV). Unicamp e UERJ seguem bloqueadas por `robots.txt`; as demais bancas continuam em avaliação, sem download.
