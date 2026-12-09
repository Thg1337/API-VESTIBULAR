# Busca: paridade REST × acervo estático

Data: 2026-12-08  
Worktree: `C:\Users\thg\.local\share\opencode\worktree\ae00b9\busca-paridade`  
Banco de referência (somente leitura): `D:\API-VESTIBULAR-COPIA\data\enem.db`

> Nota de integração final (2026-12-08): este relatório registra a implementação
> inicial. No export final, após UFRN/ENEM e a revisão Fuvest 1993/1995, o
> acervo tem **1.029 assets** e **7.213 simulados**; `search-index.json` tem
> **3.122.693 B brutos / 1.293.934 B gzip** e a primeira busca soma
> **3.142.391 B / 1.295.933 B gzip**. A validação final passou **28/28 casos**
> e o vocabulário ficou **idêntico ao FTS5 (49.635 termos / 454.000 postings,
> 0 diferenças)**; **123 testes em 13 arquivos** passaram. Estado atual em
> `reports/reauditoria_2026-12-08.md`.

## Objetivo

Reproduzir a divergência `simulado=true&search=energia` (161 na REST × 169 no estático), definir uma única regra de busca para REST e estático, implementar a paridade e reduzir o payload da primeira busca estática.

## Causa

O cliente estático antigo normalizava o enunciado e usava `String.includes()`:

```js
tokens.every((token) => haystack.includes(token))
```

A REST usa FTS5, que compara **tokens inteiros**. Por isso `energia` casava, no estático, dentro de `energias`, `bioenergia` e de palavras concatenadas na extração do enunciado.

Extras reproduzidos em `simulado=true&search=energia` (169 − 161 = 8):

| ID | Trecho que causou o falso positivo |
|---|---|
| 3693 | `energias` |
| 4854 | `energias` |
| 5577 | `...obtencaodeenergia...` |
| 5660 | `...sobreessafontedeenergia...` |
| 5676 | `...energianecessariaaseusprocessosvitais...` |
| 5685 | `...aenergiapotencial...`, `...aenergiadequebrade...` |
| 5690 | `...fornecidaenergia...` |
| 5693 | `...gerarenergia...`, `...80kjdeenergia...` |

Sem `simulado`, o antigo cliente retornava **250** contra **241** da REST; o nono extra era o ID 2205 (`bioenergia`). O cliente antigo também incluía metadados (`subject`, `topic`, `area`, `language`, `source`, `year`, `number`) no texto pesquisável, enquanto a REST sempre pesquisou apenas `statement_text`. Isso foi removido: metadado agora só participa por filtro exato.

## Regra única adotada

1. Normalizar com **NFD** (não NFKD), remover marcas combinantes e converter para minúsculas.
2. Tokenizar com `[\p{L}\p{N}\p{Co}]+` (inclui caracteres de uso privado que o
   `unicode61` mantém no token).
3. Cada token da consulta precisa existir como **token inteiro** no enunciado. Vários termos são combinados com **AND**.
4. Acentos, caixa, hífens e pontuação não fazem parte do token. `COVID-19` equivale a `covid` AND `19`.
5. O texto pesquisa **somente o enunciado**. Metadados nunca entram no haystack.
6. Filtros explícitos são igualdades exatas e valem em **AND** com o texto. Um filtro não amplia nem substitui a busca textual.
7. `simulado=true` usa o critério já existente (múltipla escolha, não anulada, gabarito verificado, alternativas utilizáveis). `simulado=false` é o complemento explícito, implementado com `not coalesce(<condição>, 0)` para não deixar `NULL` escapar.

NFD, e não NFKD, porque o tokenizador `unicode61` do FTS5 preserva símbolos como `𝑎` e `²` como tokens próprios. NFKD os converteria para `a` e `2`, criando resultados que a REST não encontra. Os dois lados agora usam exatamente a mesma normalização; o tokenizador também dobra `µ→μ`, `ϕ→φ` e `ς→σ`, como o `unicode61`.

## Implementação

- `src/search/index-format.ts`: formato v3 do índice, normalização/tokenização compartilhada, dicionários, flags, vocabulário ordenado e postings em base64 de deltas LEB128. Mantém `preview` de 180 caracteres. Postings completos foram escolhidos em vez de “tail-only” para manter o decoder simples e exato.
- `scripts/export-static.ts`: gera `search-index.json` v3, publica `searchIndexFormatVersion: 3` e `searchIndexTokenizer: unicode61-nfd-lower` no `index.json`.
- `scripts/static-api-client.js`: detecta `formatVersion >= 3`, decodifica postings, aplica a mesma regra de token inteiro e os mesmos filtros da REST. Continua lendo exports v1 (só `preview`) e v2 (`searchText`), agora com a regra token-exata. `getQuestion()` entende as linhas v3 quando não há `question-map.json`.
- `src/api/repository.ts`: filtros `answer`, `status`, `hasImage`, `answerVerified`; `simulado=false` como complemento; `toFtsQuery` passou de NFKD para NFD.
- `src/api/schemas.ts`: `SearchQuerySchema` ganhou `examId`, `subject`, `topic`, `language`, `questionType`, `answer`, `status`, `hasImage` e `answerVerified`.
- `src/api/app.ts`: descrição do OpenAPI documenta token inteiro, AND e precedência dos filtros.
- Testes: `tests/search-parity.test.ts` (REST × estático no mesmo fixture), `tests/static-client.test.mjs` (v3, v2, v1 e filtros) e `tests/api-search.test.ts` (token inteiro, filtros novos, `simulado=false`, OpenAPI).
- Documentação: `docs/INTEGRACAO.md`, `README.md` e `DEPLOY.md` descrevem o v3, a regra e os tamanhos.

## Medições

O `search-index.json` é independente da consulta: a busca geral e a filtrada baixam o mesmo arquivo. O que muda é o payload de resultado.

### Índice

| Arquivo | Antes (v2) | v3 na medição inicial | Redução |
|---|---:|---:|---:|
| `search-index.json` | 7.410.610 B | 3.123.096 B | 57,9% |
| `search-index.json.gz` | 1.844.434 B | 1.294.516 B | 29,8% |
| `index.json` | 19.650 B | 19.699 B | +0,2% |
| `index.json.gz` | 1.975 B | 2.002 B | +1,4% |
| Primeira busca (`index.json` + `search-index.json`) | 7.430.260 B | 3.142.795 B | 57,7% |
| Primeira busca, gzip | 1.846.409 B | 1.296.518 B | 29,8% |

No momento da medição inicial, o export tinha 93 provas, 7.377 questões, 36.573 alternativas, 1.012 assets e 5.185 simulados. O export final tem 1.029 assets, 7.213 simulados e 49.635 termos/postings.

### Resultados de `search=energia` (limite 500)

| Consulta | Antes | Depois | Payload antes | Payload depois |
|---|---:|---:|---:|---:|
| Geral | 250 (REST: 241) | 241 | 276.079 B / 72.484 B gz | 113.565 B / 22.786 B gz |
| `simulado=true` | 169 (REST: 161) | 161 | 187.844 B / 49.863 B gz | 75.666 B / 15.565 B gz |

Comparando os **mesmos conjuntos de IDs** no formato antigo (para isolar o efeito do formato, não do bug):

| Consulta | IDs | Payload v2 para os IDs corretos | Payload v3 |
|---|---:|---:|---:|
| Geral | 241 | 268.148 B / 70.543 B gz | 113.565 B / 22.786 B gz |
| `simulado=true` | 161 | 180.847 B / 48.117 B gz | 75.666 B / 15.565 B gz |

Ou seja, além de corrigir a paridade, o payload de resultado caiu cerca de 58% bruto e 68% gzip para os mesmos IDs.

## Verificação

- `pnpm.cmd typecheck`: passou.
- `pnpm.cmd lint`: passou.
- `pnpm.cmd test`: **107 testes, 12 arquivos** na rodada inicial; **123 testes, 13 arquivos** na validação final.
- `PUBLIC_ASSET_BASE_URL=./assets pnpm.cmd export:static`: passou; 93 provas / 7.377 questões; índice formato 3.
- Validação final: **28/28 casos** de ordem/tokenização e **37/37** casos de
  sequência completa, 0 divergências; vocabulário FTS5 × estático **idêntico**
  (49.635 termos / 454.000 postings, 0 diferenças).
- Comparação real REST × estático no banco de referência (rodada inicial): **26 casos, 0 divergências**, incluindo:
  - `energia`, `energias`, `bioenergia`, `fotossíntese`, `fotossintese`, `COVID-19`, `criptografia`, `fuvest`, `natureza`, `𝑎`, `²`;
  - `simulado=true`, `simulado=false`, `area`, `source`, `institution`, `year`, `day`, `language`, `answer`, `answerVerified`, `hasImage`, `questionType`;
  - `a` com paginação completa: **6.181 IDs** iguais dos dois lados.
- `getQuestion()` verificado no export v3 com IDs 3693 e 1; ID inexistente 7377 retorna o erro esperado.
- Nenhum commit, push, reset, clean ou checkout foi feito.

## Pendências e observações

- Ordem resolvida: a listagem usa ano desc/número/idioma/id e a busca textual usa id asc nos dois lados. Validação real: **28 casos** de ordem/tokenização e **37 casos** de sequência completa, 0 divergências de conjunto e de ordem; a paginação foi coberta por testes.
- O download inicial do estático ainda é de 3,12 MB brutos (1,29 MB gzip). Protótipos com postings apenas da cauda do enunciado ficaram em cerca de 2,69 MB / 1,10 MB gzip, mas não foram adotados para manter o decoder simples e a cobertura exata.
- Exports v1/v2 continuam legíveis, mas o cliente novo aplica a regra token-exata também a eles. Clientes antigos que ainda usam `includes()` continuam com o comportamento antigo.
- A publicação precisa subir `index.json`, `search-index.json` e `api-client.js` juntos. Um cliente antigo lendo o índice v3 não funciona; o cliente novo lendo índice v2 funciona.
- O `question-map.json` continua sendo gerado e usado por `getQuestion()` quando presente.
