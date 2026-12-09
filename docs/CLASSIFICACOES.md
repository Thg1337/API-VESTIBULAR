# Disciplina e tópico por questão

## Situação atual (2026-12-09)

O banco versionado tem **100 provas, 7.959 questões e 38.979 alternativas**. A
cobertura real de classificação por questão é:

| campo | questões preenchidas | total | observação |
|---|---:|---:|---|
| `subject` | 0 | 7.959 | nenhuma fonte usada publica disciplina por questão |
| `topic` | 0 | 7.959 | nenhuma fonte usada publica tópico por questão |
| `GET /v1/subjects` | — | — | retorna `200 []` porque não há `subject` não nulo |

Isso não é um bug da rota: é o estado real do acervo. A rota agrega apenas
classificações existentes e foi coberta por testes com dados controlados.

## Disponibilidade por fonte

| fonte | questões | período | campo por questão | `subject` | `topic` | evidência |
|---|---:|---|---|---|---|---|
| enem.dev | 2.764 | 2009–2023 | `discipline` | não | não | `docs/API_NOTES.md` registra que a API só devolve `discipline`; o cache em `data/cache/*.json.gz` confirma as chaves |
| INEP | 555 | 2024–2026 | `area` e dia | não | não | PDFs oficiais separados por área/dia; `src/inep/import.ts` só grava `area` |
| FGV | 720 | 2021–2027 | cabeçalhos de seção | não | não | `tools/pdf-ingest/extract_fgv.py` mapeia apenas `Matemática`, `Língua Portuguesa`, `Inglês` e `Ciências Humanas` para área/idioma |
| Fuvest | 3.104 | 1977–2026 | nenhum | não | não | `src/fuvest/import.ts` grava `area = 'indefinida'`; relatórios registram que área/assunto não aparecem no PDF |
| UFRN | 312 | 2011–2013 | cabeçalhos de seção | não | não | `tools/pdf-ingest/extract_ufrn.py` mapeia apenas as quatro áreas; não há disciplina/tópico por questão |
| Unicamp | 504 | 2021–2027 | nenhum | não | não | `src/unicamp/import.ts` grava `area = 'indefinida'`; a 1ª fase é interdisciplinar |

### Por que não preencher

- `area` é uma classificação mais ampla e **não** foi copiada para `subject`.
- Os rótulos de seção da FGV/UFRN são de área ou de idioma, não uma
  disciplina/tópico por questão.
- A Fuvest não traz nem a área no PDF; inferir disciplina pelo enunciado seria
  adivinhação.
- Criar categorias genéricas como “Geral” ou “Outros” só para a rota deixar de
  retornar `[]` violaria a regra de não inventar dados.

## Mecanismo de preenchimento retroativo

O script `scripts/backfill-classifications.ts` aplica um mapping explícito e
reproduzível. Ele não lê enunciados nem deduz rótulos: só grava o que estiver
no arquivo de mapping, com evidência oficial.

### Chave de associação

A chave é a mesma que identifica uma questão sem ambiguidade:

```text
source + year + day + number + language
```

- `source`: `enem.dev`, `inep`, `fuvest`, `fgv` ou `ufrn`.
- `day`: `null` para ENEM/INEP; número do dia/edição para as demais bancas.
- `language`: `null` para ausência de idioma; `ingles`/`espanhol` quando a
  questão existe em mais de uma variante.

No SQLite, `language = null` é consultado como `language_key = ''`. O script
considera prova, edição, dia e variante de idioma, e ignora registros sem
correspondência inequívoca.

### Formato de `data/classifications.json`

O arquivo `data/classifications.json` está vazio porque não há dados oficiais
suficientes. O formato para uma futura fonte é:

```json
{
  "version": 1,
  "entries": [
    {
      "source": "fgv",
      "year": 2026,
      "day": 2,
      "number": 1,
      "language": null,
      "subject": "Matemática",
      "topic": "Progressão aritmética",
      "evidence": "https://exemplo-oficial/..."
    }
  ]
}
```

Regras aplicadas:

- só preenche `subject`/`topic` quando o campo no banco é `NULL`;
- valores já existentes são preservados e contados como “preservados”;
- entradas inválidas, sem prova, sem questão ou com chave duplicada conflitante
  são ignoradas e contadas no relatório;
- a segunda execução não altera nenhum registro (idempotência);
- IDs, vínculos com provas, alternativas, gabaritos e imagens não são tocados.

### Comandos

```powershell
# simulação: calcula o que mudaria, sem gravar
pnpm.cmd backfill:classifications -- --dry-run

# aplicação
pnpm.cmd backfill:classifications

# mapping e relatório alternativos
pnpm.cmd backfill:classifications -- --mapping data/classifications.json --report reports/backfill-classifications.md
```

O relatório padrão é `reports/backfill-classifications.md` e mostra cobertura
antes/depois por fonte, além de `sem prova`, `sem questão`, `ambíguas` e
`inválidas`.

## Testes

- `tests/classifications.test.ts`: banco em memória com questões controladas;
  cobre preenchimento somente de `NULL`, preservação de valores existentes,
  chave com idioma, mapping duplicado/conflitante, ausência de prova/questão,
  dry-run e segunda execução sem alterações.
- `tests/api.test.ts`: agregação de `/v1/subjects` (inclusive `topic = NULL` e
  `subject` vazio) e filtros `subject`/`topic` na rota de questões.

Os testes controlados comprovam o comportamento da API e do mecanismo. O
acervo real continua com cobertura **0/7.959** em ambos os campos porque a
fonte não fornece o dado; uma rota vazia é o resultado correto nesse cenário.
