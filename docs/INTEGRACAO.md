# Integração com o acervo estático

O acervo publicado no GitHub Pages é somente leitura e serve JSONs estáticos. Não precisa de chave, e o Pages responde com `Access-Control-Allow-Origin: *`, então pode ser consumido por qualquer domínio.

**Base URL:** https://thg1337.github.io/API-VESTIBULAR/

## Arquivos disponíveis

| Arquivo | Conteúdo |
|---|---|
| `index.json` | Catálogo das 93 provas, totais, fontes e nomes dos arquivos de cada prova. |
| `search-index.json` | Uma entrada leve por questão (metadados e prévia de 180 caracteres) para busca. |
| `question-map.json` | Mapa `id da questão -> id da prova`, para buscar uma questão sem carregar o índice inteiro. |
| `<ano>-<fonte>-<dia>-<id>.json` | Prova completa: enunciados, alternativas, gabarito e assets. |
| `api-client.js` | Cliente ES module sem dependências, com cache e busca. |
| `assets/...` | Imagens WebP. As URLs no JSON são relativas à base do acervo (`./assets/...`), não à página que consome o JSON. |

Todos os arquivos também têm uma versão `.gz` (exceto `api-client.js` e as imagens).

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
- `getQuestion(id)` — questão individual (usa o índice de busca).
- `search(texto, { year, source, day, area, subject, language, answer, hasImage, limit, offset })` — busca leve.
- `imageUrl(url)` — resolve a URL relativa da imagem.
- `resolveHtml(html)` — reescreve `./assets/...` e `/assets/...` no enunciado para URL absoluta.
- `refresh()` — descarta o cache do catálogo.

O cliente usa `import.meta.url`, então funciona tanto no Pages quanto em uma cópia local.

Em anos com várias provas (por exemplo, 2026 tem ENEM, Fuvest e FGV), informe `source` e/ou `day`; sem filtro, `findExam` retorna a primeira prova correspondente do catálogo.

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
  "generatedAt": "2026-12-07T17:01:00.457Z",
  "totalExams": 93,
  "totalQuestions": 7244,
  "totalAlternatives": 35908,
  "totalAssets": 419,
  "assetBase": "./assets",
  "searchIndex": "search-index.json",
  "questionMap": "question-map.json",
  "sources": [{ "source": "fgv", "exams": 12, "questions": 720 }],
  "exams": [
    {
      "id": 181,
      "year": 2026,
      "day": 2,
      "source": "fgv",
      "questions": 60,
      "json": "2026-fgv-dia-2-181.json",
      "gz": "2026-fgv-dia-2-181.json.gz"
    }
  ]
}
```

Cada questão no arquivo da prova tem `id`, `examId`, `number`, `area`, `subject`, `topic`, `language`, `statementHtml`, `statementText`, `answer`, `status`, `hasImage`, `alternatives[]` e `assets[]`. Cada asset tem `url`, `altText`, `alternativeLetter` (`A`–`E` quando a imagem é uma alternativa visual, ou `null`), `width`, `height` e `bytes`.

`alternativeLetter` é `null` para figuras do enunciado e `A`–`E` para figuras que pertencem à alternativa correspondente; renderize essas figuras ao lado da alternativa, não no enunciado. Em alternativas visuais, a descrição específica da alternativa está em `alternatives[].text`; o `altText` do asset pode repetir a descrição geral do enunciado. `hasImage` pode ser `true` mesmo com `assets: []` quando a imagem está inline no `statementHtml` (caso das imagens históricas do enem.dev); não use `assets.length` como substituto de `hasImage`.

O `totalAssets` do catálogo conta os assets registrados na tabela `assets`; as duas imagens compartilhadas inline no HTML não entram nesse total. As entradas de `search-index.json` são resumos: para obter enunciado e alternativas completas, carregue o arquivo da prova indicado por `examId`.

Para exibir `statementHtml` em outro site, use `api.resolveHtml(question.statementHtml)` antes de inserir no DOM. Isso converte imagens locais (`./assets/...`) para URLs absolutas. Para um asset isolado, use `api.imageUrl(asset.url)` ou resolva contra a base do acervo (`new URL(asset.url, 'https://thg1337.github.io/API-VESTIBULAR/')`); em uma página de outro domínio, `./assets/...` apontaria para o domínio errado. Sanitize o HTML com uma biblioteca como DOMPurify antes de usar `innerHTML`; para texto simples, use `statementText`.

## Cache e atualização

O GitHub Pages envia `ETag` e `Cache-Control: max-age=600`. O cliente revalida `index.json` com `cache: 'no-cache'`; os arquivos de prova ficam em cache em memória. Para forçar uma atualização em uma aplicação de longa duração, chame `api.refresh()`.

O catálogo é regenerado a cada push na `main` pelo workflow `.github/workflows/pages.yml`. O campo `generatedAt` permite detectar uma nova versão.

## Limites

- É um acervo **estático**: não há paginação server-side, filtros por query string nem endpoint `/v1`.
- Para a API REST completa (Hono/Node, com `/v1/exams`, `/v1/search`, OpenAPI e rate limit), rode `pnpm.cmd start` ou publique o projeto em um host Node.
- O campo `license` é `incerto` e algumas bancas exigem verificação de reuso. Consulte `DATA_SOURCES.md` e `docs/LICENCAS.md` antes de redistribuir.
