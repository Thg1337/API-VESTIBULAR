# Integração com o acervo estático

O acervo publicado no GitHub Pages é somente leitura e serve JSONs estáticos. Não precisa de chave, e o Pages responde com `Access-Control-Allow-Origin: *`, então pode ser consumido por qualquer domínio.

**Base URL:** https://thg1337.github.io/API-VESTIBULAR/

## Arquivos disponíveis

| Arquivo | Conteúdo |
|---|---|
| `index.json` | Catálogo das 100 provas, totais, fontes e nomes dos arquivos de cada prova. |
| Campo `searchIndex` do catálogo | Índice v3 com metadados, prévia, vocabulário e ocorrências no enunciado inteiro. |
| Campo `questionMap` do catálogo | Mapa que associa cada questão à sua prova. |
| Campo `exams[].json` do catálogo | Prova completa com enunciados, alternativas, gabarito e assets. |
| `api-client.js` | Cliente ES module sem dependências, com cache e busca. |
| `assets/...` | Imagens WebP. As URLs no JSON são relativas à base do acervo (`./assets/...`), não à página que consome o JSON. |

Todos os JSONs também têm uma versão `.gz`. Os nomes do índice, do mapa e dos arquivos de prova incluem hashes do conteúdo. Leia esses caminhos do mesmo `index.json` para manter a revisão coerente.

## Cliente pronto (recomendado)

```html
<script type="module">
  import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

  const api = createClient();
  const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
  const questions = await api.getQuestions(exam.id);
  const question = await api.getQuestion(questions[0].id);
  const results = await api.search('fotossíntese', { area: 'natureza', limit: 10 });

  console.log(exam, questions.length, question, results.total);
</script>
```

Principais métodos:

- `getIndex()` — catálogo completo.
- `listExams()` — lista de provas.
- `findExam(id | { year, source, day })` — localiza uma prova.
- `getExam(id | seletor)` — payload completo da prova.
- `getQuestions(id | seletor)` — array de questões.
- `getQuestion(id)` — questão individual via mapa de IDs.
- `search(texto, { examId, year, source, institution, day, area, subject, topic, language, answer, status, hasImage, answerVerified, questionType, simulado, limit, offset })` — busca tolerante a acentos e caixa no enunciado inteiro; filtros explícitos são comparações exatas em AND com o texto.
- `imageUrl(url)` — resolve a URL relativa da imagem.
- `resolveHtml(html)` — reescreve `./assets/...` e `/assets/...` no enunciado para URL absoluta.
- `refresh()` — recarrega o catálogo e limpa o cache em memória.

O cliente usa `import.meta.url` como base padrão, então funciona tanto no Pages quanto em uma cópia local. A opção `baseUrl` aceita a URL de diretório com ou sem barra final. IDs de prova e questão podem ser números ou strings numéricas.

Em anos com várias provas (por exemplo, 2026 tem ENEM, Fuvest, FGV e Unicamp), informe `source` e/ou `day`; sem filtro, `findExam` retorna a primeira prova correspondente do catálogo.

### Busca

`search(texto, filtros)` normaliza caixa, acentos e dígitos subscritos:

```js
await api.search('fotossíntese');  // mesmo total de:
await api.search('fotossintese');
await api.search('FOTOSSINTESE');
await api.search('H₂CO₃');          // mesmo resultado de H2CO3
await api.search('COVID-19');       // vira ["covid", "19"], sem erro
await api.search('criptografia');   // acha termos depois dos 180 caracteres
```

A busca REST e Pages exige cada termo como **token inteiro** no enunciado. Hífens e pontuação separam tokens, e todos os tokens são combinados com AND. Uma consulta só de pontuação retorna zero resultados. Os resultados da busca textual são ordenados pelo ID da questão.

Use `limit` inteiro entre 1 e 100 (padrão 20) e `offset` inteiro a partir de 0 (padrão 0). No Pages, a consulta vazia lista o acervo por ano decrescente, número, idioma e ID. Na REST, use a rota de listagem de questões da prova para navegar sem consulta textual. `/v1/search` exige `q` de 1 a 200 caracteres.

Os filtros explícitos (`examId`, `institution`, `source`, `year`, `day`, `area`, `subject`, `topic`, `language`, `questionType`, `answer`, `status`, `hasImage`, `answerVerified` e `simulado`) são comparações exatas e valem em AND com o texto. Eles não entram no texto e nunca ampliam a busca: se nenhum resultado satisfizer texto e filtros, a resposta é vazia. `simulado: false` funciona como filtro complementar; omitir o campo mantém o acervo completo. O critério de `simulado: true` é o mesmo da REST: múltipla escolha, não anulada, com `answerVerified: true`, gabarito presente e todas as alternativas utilizáveis (texto ou imagem em `assets[]` com `alternativeLetter`).

O índice v3 traz `vocabulary` (termos ordenados), `postings` (índices de questões por termo, em base64 de deltas LEB128), `dictionaries` (valores repetidos) e `questions` (linhas compactas com metadados, flags e `preview`). A primeira busca baixa o catálogo e o índice indicado em `searchIndex`.

O cliente lê exports v1/v2 (com `preview` ou `searchText`) e v3. Em uma integração direta, escolha o parser pelo campo `formatVersion` e normalize as consultas de acordo com `tokenizer`. O catálogo também informa esses valores em `searchIndexFormatVersion` e `searchIndexTokenizer`.

## Sem cliente

```js
const base = 'https://thg1337.github.io/API-VESTIBULAR';
const index = await fetch(`${base}/index.json`, { cache: 'no-cache' }).then((r) => r.json());
const exam = index.exams.find((item) => item.year === 2026 && item.source === 'fgv' && item.day === 2);
const payload = await fetch(`${base}/${exam.json}`).then((r) => r.json());

console.log(payload.data); // questões da prova
```

Exemplo em Python:

```python
import json, urllib.request

base = "https://thg1337.github.io/API-VESTIBULAR"
with urllib.request.urlopen(f"{base}/index.json") as response:
    index = json.load(response)

exam = next(e for e in index["exams"] if e["year"] == 2026 and e["source"] == "fgv" and e["day"] == 2)
with urllib.request.urlopen(f"{base}/{exam['json']}") as response:
    payload = json.load(response)

print(exam["json"], len(payload["data"]))
```

## Formato do catálogo

`index.json` contém:

```json
{
  "formatVersion": 1,
  "generatedAt": "2026-12-09T01:22:48.960Z",
  "totalExams": 100,
  "totalQuestions": 7959,
  "totalAlternatives": 38979,
  "totalAssets": 3231,
  "totalSimuladoQuestions": 7824,
  "assetBase": "./assets",
  "searchIndex": "search-index.<hash>.json",
  "searchIndexFormatVersion": 3,
  "searchIndexTokenizer": "unicode61-nfd-lower-subscript-digits",
  "questionMap": "question-map.<hash>.json",
  "sources": [{ "source": "fgv", "exams": 12, "questions": 720 }],
  "exams": [
    {
      "id": 181,
      "year": 2026,
      "day": 2,
      "source": "fgv",
      "questions": 60,
      "json": "2026-fgv-dia-2-181.<hash>.json",
      "gz": "2026-fgv-dia-2-181.<hash>.json.gz"
    }
  ]
}
```

Cada questão no arquivo da prova tem `id`, `examId`, `number`, `area`, `subject`, `topic`, `language`, `statementHtml`, `statementText`, `answer`, `status`, `hasImage`, `answerVerified`, `questionType`, `simulado`, `alternatives[]` e `assets[]`. Cada asset tem `url`, `altText`, `alternativeLetter` (`A`–`E` quando a imagem é uma alternativa visual, ou `null`), `width`, `height` e `bytes`.

`alternativeLetter` é `null` para figuras do enunciado e `A`–`E` para figuras que pertencem à alternativa correspondente. Renderize essas figuras ao lado da alternativa. A descrição pode estar em `alternatives[].text` ou no `altText` do asset. `hasImage` considera assets vinculados, imagens no HTML do enunciado ou do contexto e alternativas que ainda usam a URL legada em `text`.

O `totalAssets` do catálogo conta os registros públicos da tabela `assets`. O conjunto de imagens publicadas inclui as referências inline e pode compartilhar arquivos entre questões. Para obter enunciado HTML e alternativas, carregue a prova indicada por `examId` no resultado da busca. Use a prévia para exibição. A busca usa as ocorrências do enunciado inteiro.

O formato v3 do índice tem os seguintes campos.

- `formatVersion`: `3`.
- `tokenizer` identifica as regras de normalização. `unicode61-nfd-lower-subscript-digits` converte os dígitos `₀–₉` em `0–9` antes de aplicar NFD, remover acentos e converter para minúsculas. Os tokens são sequências de `[\p{L}\p{N}\p{Co}]+` e as variantes `µ→μ`, `ϕ→φ` e `ς→σ` seguem o `unicode61` do FTS5. Índices v3 antigos com `unicode61-nfd-lower` preservam os subscritos.
- `rowFields`: ordem das colunas de cada linha em `questions`.
- `dictionaries`: valores de `source`, `institution`, `area`, `subject`, `topic`, `language`, `answer`, `status` e `questionType`; as linhas guardam o índice.
- `questions`: linhas `[id, examId, year, day, source, institution, number, area, subject, topic, language, answer, status, questionType, flags, preview]`. Em `flags`, o bit 1 é `hasImage`, o bit 2 é `answerVerified` e o bit 4 é `simulado`.
- `vocabulary` e `postings`: termos ordenados e lista de linhas por termo, com deltas LEB128 em base64.

Para exibir `statementHtml` em outro site, use `api.resolveHtml(question.statementHtml)` antes de inserir no DOM. Isso converte imagens locais (`./assets/...`) para URLs absolutas. Para um asset isolado, use `api.imageUrl(asset.url)` ou resolva contra a base do acervo (`new URL(asset.url, 'https://thg1337.github.io/API-VESTIBULAR/')`); em uma página de outro domínio, `./assets/...` apontaria para o domínio errado. Sanitize o HTML com uma biblioteca como DOMPurify antes de usar `innerHTML`; para texto simples, use `statementText`.

## Cache e atualização

O cliente revalida `index.json` com `cache: 'no-cache'` e reutiliza os arquivos carregados em memória. Chame `api.refresh()` para obter o catálogo atualizado. Cada leitura usa o catálogo que a iniciou. Se o deploy retirar um arquivo antigo e o Pages responder 404, o cliente revalida o catálogo e repete a leitura inteira uma vez. Falhas de rede e HTTP 503 são descartadas do cache para permitir a próxima tentativa.

O catálogo é regenerado a cada push na `main` pelo workflow `.github/workflows/pages.yml`. O campo `generatedAt` permite detectar uma nova versão.

## API REST equivalente

Para consumir com filtros no servidor, rode `pnpm.cmd start` e use `http://localhost:3000`:

```powershell
curl.exe "http://localhost:3000/v1/exams?institution=fuvest&year=2026"
curl.exe "http://localhost:3000/v1/exams/id/181/questions?simulado=true"
curl.exe "http://localhost:3000/v1/search?q=COVID-19&area=natureza&year=2021"

# Filtros de seleção compatíveis com a prova do caminho
curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=fgv&day=2&institution=fgv&limit=5"

# ENEM/INEP não tem instituição: use source=inep
curl.exe "http://localhost:3000/v1/exams/id/20/questions?source=inep&limit=5"

# Conflito: a prova 181 é FGV, não INEP
curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=inep"
# 400 {"error":{"code":"conflicting_filters","message":"..."}}
```

Na rota `/v1/exams/id/:id/questions`, o `id` do caminho é a autoridade da
prova. Os filtros de seleção `examId`, `source`, `day` e `institution` não são
sobrescritos: eles só são aceitos quando descrevem a mesma prova. `examId`
precisa ser igual ao id do caminho; `source` ao `source` da prova; `day` ao
`day` da prova (provas com `day = null`, como o ENEM/INEP, não aceitam `day`);
e `institution` ao slug da instituição (`fuvest`, `fgv` ou `ufrn`). Em
conflito, a resposta é **400** `conflicting_filters`. O ENEM/INEP tem
`institution_id = NULL`, então use `source=inep` — `institution=inep` não
existe. Filtros de questão (`area`, `subject`, `topic`, `language`, `phase`,
`questionType`, `simulado`) e paginação continuam valendo. A rota por ano
(`/v1/exams/:year/questions`) mantém o comportamento anterior.

O Swagger fica em `http://localhost:3000/docs` e o contrato em `/openapi.json`. A busca REST aceita `examId`, `institution`, `year`, `area`, `source`, `day`, `subject`, `topic`, `language`, `questionType`, `answer`, `status`, `hasImage`, `answerVerified` e `simulado`; a consulta é sanitizada antes do FTS5. Texto e filtros são AND: o texto só olha o enunciado e cada filtro é uma comparação exata. A mesma regra vale para o acervo estático.

## Limites

- É um acervo **estático**: a paginação e os filtros são feitos no navegador; não há endpoint `/v1` no Pages.
- Para a API REST completa (Hono/Node, com `/v1/exams`, `/v1/search`, OpenAPI e rate limit), rode `pnpm.cmd start` ou publique o projeto em um host Node.
- O campo `license` é `incerto` e algumas bancas exigem verificação de reuso. Consulte `DATA_SOURCES.md` e `docs/LICENCAS.md` antes de redistribuir.
