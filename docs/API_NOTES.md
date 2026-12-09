# Notas das fontes do ENEM

Este documento registra o formato real das fontes usadas para o ENEM: a API
pública **enem.dev** (2009–2023) e os **PDFs oficiais do INEP** (2024–2026).
Para a API deste repositório, veja [`ENDPOINTS.md`](ENDPOINTS.md).

## Fonte A — API enem.dev (2009–2023)

- Base: `https://api.enem.dev/v1`, sem autenticação, somente `GET`.
- Documentação: `https://docs.enem.dev`.
- Spec real: `GET https://api.enem.dev/v1` (OpenAPI 3.0.3).
- O site declara que os dados são públicos/domínio público (Art. 8º da Lei
  9.610/1998). O **código** do projeto é GPL-2.0 e **não foi copiado**; apenas a
  API pública é consumida.

### Endpoints e parâmetros

| Endpoint | Parâmetros |
|---|---|
| `GET /exams` | nenhum |
| `GET /exams/{year}` | `year` (path, string) |
| `GET /exams/{year}/questions` | `year`, `limit`, `offset`, `language` |
| `GET /exams/{year}/questions/{index}` | `year`, `index`, `language` |

Os valores observados de `language` são `espanhol`, `ingles` e `null`. A lista de
idiomas de cada prova vem em `languages[].value`.

### Formato real

`GET /exams` retorna uma lista com `title`, `year`, `disciplines` e `languages`.
`GET /exams/{year}/questions` retorna um envelope `metadata` + `questions`:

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
      "context": "**TEXTO I**\n\n...",
      "files": [],
      "correctAlternative": "A",
      "alternativesIntroduction": "...",
      "alternatives": [
        { "letter": "A", "text": "...", "file": null, "isCorrect": true }
      ]
    }
  ]
}
```

### Particularidades

- `context` é **Markdown**, não HTML. A conversão para `statement_html` é nossa; o
  texto original não é reescrito.
- `files` repete URLs de imagem já presentes em `context`; algumas alternativas
  têm `file` próprio.
- `title` é redundante; `index` se repete entre idiomas (`1/espanhol` e
  `1/ingles` são questões diferentes).
- `discipline` observado: `linguagens`, `ciencias-humanas`, `ciencias-natureza`,
  `matematica`. O contrato da API usa `linguagens|humanas|natureza|matematica`,
  com mapeamento explícito.
- Não há `subject`, `topic`, `day`, `source`, `source_url` nem `answer_verified`
  na fonte. Esses campos permanecem `NULL` ou são preenchidos por fontes oficiais.
- Em 2023, as 181 questões coletadas tinham 5 alternativas A–E e exatamente uma
  correta. As questões 34 e 174 não existem na lista; isso é registrado, não
  inventado.

### Limites e paginação

Cabeçalhos observados em respostas 200:

```text
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 9
X-RateLimit-Reset: 10000
Cache-Control: public, max-age=0, must-revalidate
```

A documentação fala em 1 requisição por segundo, com janela recalculada a cada
10 s; os cabeçalhos reais indicam 10 requisições por janela de 10 s. O cliente de
ingestão usa o limite mais restritivo e backoff em 429.

A paginação da fonte é instável: quatro páginas de 50 retornaram 49, 51, 51 e 30
itens (181 no total), enquanto `metadata.total` era 183, com repetições e índices
faltando. Por isso a ingestão usa `GET /exams/{year}` como lista canônica de pares
`(index, language)` e busca cada questão individualmente.

## Fonte C — gabaritos oficiais do INEP

Página oficial:

`https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos`

Os gabaritos são usados para conferência. Divergência vira
`answer_verified = false` e uma linha em
[`reports/divergencias.md`](../reports/divergencias.md), sem correção automática.

Exemplos de URLs de gabaritos (lidas na página, não inventadas):

```text
https://download.inep.gov.br/enem/provas_e_gabaritos/2023_GB_impresso_D1_CD{1,2,3,4,9,10}.pdf
https://download.inep.gov.br/enem/provas_e_gabaritos/2023_GB_impresso_D2_CD{5,6,7,8,11,12}.pdf
```

Particularidades verificadas:

- Gabaritos do 1º dia cobrem as questões 1–90; os do 2º dia cobrem 91–180.
- Os PDFs trazem inglês e espanhol em colunas separadas nas questões 1–5.
- Questões marcadas como "Anulado" recebem `status = 'anulada'`, preservando o
  gabarito original da fonte.
- O extrator `pdfjs-dist` pode devolver números como `12 1`; o parser reagrupa.
- O download atual usa `fetch` nativo com timeout de 120 s e grava o PDF apenas
  após o corpo completo. Não usa PowerShell.

## Fonte A2 — ENEM 2024–2026 (PDFs oficiais)

A enem.dev não publica 2024–2026 (`404` real). Esses anos vêm dos PDFs oficiais do
INEP, na página `provas-e-gabaritos/<ano>`.

- Versões usadas: **"Leitor de tela (NVDA)"** (texto linearizado, uma questão por
  página) e os gabaritos do mesmo caderno.
- 2024: D1 `2024_Dia_1_P1_LC_CH_Caderno_09_Laranja_NVDA.pdf` +
  `2024_GB_impresso_D1_CD9.pdf`; D2
  `2024_Dia_2_P1_CN_MT_Caderno_11_Laranja_NVDA.pdf` +
  `2024_GB_impresso_D2_CD11.pdf`.
- 2025 e 2026 seguem o mesmo padrão, com os cadernos e gabaritos do ano.
- Formatos de alternativa: 2024 usa `a. ...`; 2025 usa `a) ...`; 2026 volta a
  `a. ...`. O parser aceita ambos.
- Seções de língua estrangeira usam "opção inglês" (sem acento) em 2024 e
  "opção inglês/inglês" com acento nos demais; o parser normaliza para
  `ingles`/`espanhol`.
- 1º dia: questões 1–45 linguagens, 46–90 humanas; 2º dia: 91–135 natureza,
  136–180 matemática (conferido nos PDFs).
- Extração com `pdfplumber` em ambiente Python isolado, sem OCR. PDF baixado um
  por vez em `data/tmp` e apagado após a extração.
- Questões sem gabarito no PDF oficial são listadas em
  [`reports/inep_2024_2026.md`](../reports/inep_2024_2026.md); o gabarito nunca é
  inventado.

## Aspectos legais

- Código da enem.dev: GPL-2.0; o código deste repositório é MIT e não reutiliza o
  código deles.
- Dados do ENEM: conforme a declaração pública da enem.dev; o reuso de imagens é
  um ponto a confirmar.
- `robots.txt` da enem.dev permite acesso; a ingestão usa User-Agent
  identificável e intervalo entre requisições.
- A amostra do enemhubAPI serviu apenas como inspiração de formato/taxonomia;
  nenhum texto dela entrou no repositório.
