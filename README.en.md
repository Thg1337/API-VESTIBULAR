# Open ENEM API

A public, read-only REST API for questions from **ENEM, Fuvest, UFRN and FGV**: statement, alternatives, answer key, area, year and images. No API key required. The populated dataset ships with the repository and is reproducible with open scripts.

[Português](README.md) · [Sources and licenses](DATA_SOURCES.md) · [API notes](docs/API_NOTES.md)

Static dataset: **https://thg1337.github.io/API-VESTIBULAR/**

Read `index.json` to locate the search index (`searchIndex`), question map
(`questionMap`), and exam files (`exams[].json`). Each path includes a content
hash. Use the paths from a single catalog response for a consistent revision.
The ES module client is available at `api-client.js`.

## Current status

- SQLite database (`data/enem.db`) with **93 exams / 7,455 questions / 2,965 image assets**, FTS5, WAL and `foreign_keys = ON`; **7,322 questions** pass the `simulado=true` filter.
- ENEM: 2009–2023 via enem.dev and 2024–2026 via official INEP PDFs (18 exams / 3,319 questions).
- Fuvest: **3,104 questions in 57 exams/days**, 3 annulled, 2,987 with a verified answer key and 114 non-annulled questions without a key.
- UFRN (COMPERVE): **312 questions in 6 exams/days** (2011–2013), all with answer key, 88 with images.
- FGV (Vestibular Unificado): **720 questions in 12 editions**, 717 with answer key, 3 annulled, 78 with images.
- Hono API with OpenAPI 3.1, `/docs`, Zod validation, pagination, standard errors, CORS, ETag/Cache-Control and per-IP rate limit.
- Static export (one JSON + `.gz` per exam, index and images) in `dist-static/`.
- In-memory image pipeline (WebP via sharp), dry-run by default; the final images are versioned in `data/assets`.

## Requirements

The original spec asks for Node 20, but the development machine has **Node v24.22.3** (user decision, recorded in `docs/PROGRESS.md`). Use `pnpm@12.26.0`. On PowerShell use `pnpm.cmd`. The project can be cloned into any directory; the populated database and images are included.

## Quick start

```powershell
pnpm.cmd install
pnpm.cmd dev
```

The repository already includes the populated database. To rebuild it from scratch, run `pnpm.cmd db:migrate`, `pnpm.cmd ingest` (ENEM 2009–2023) and `pnpm.cmd import:inep` (ENEM 2024–2026) before `pnpm.cmd dev`.

Other commands: `pnpm.cmd test`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd backfill:classifications`, `pnpm.cmd images` (dry-run), `pnpm.cmd images:confirm`, `pnpm.cmd export:static`, `pnpm.cmd audit:assets`, `pnpm.cmd clean:cache`, `pnpm.cmd space`.

## Endpoints

`/v1/institutions`, `/v1/exams?institution=&source=&year=&area=`, `/v1/exams/:year?examId=`, `/v1/exams/id/:id`, `/v1/exams/:year/questions?examId=&simulado=`, `/v1/exams/id/:id/questions?source=&day=&institution=&simulado=` (the path id is authoritative; incompatible selection filters return **400**), `/v1/questions/:id`, `/v1/questions/random`, `/v1/subjects`, `/v1/search?q=&examId=&institution=&source=&year=&day=&area=&subject=&topic=&language=&questionType=&answer=&status=&hasImage=&answerVerified=&simulado=`, `/v1/health`, `/openapi.json`, `/docs`.

### Exam selection by year

`GET /v1/exams/:year` and `GET /v1/exams/:year/questions` share the same rule:

1. **No filters:** if the year has an exam with `day = null` (ENEM/INEP), it is
   returned with **200**. Otherwise, if the year has exactly one published exam,
   that exam is returned with **200**. Otherwise the response is **404**
   `not_found`.
2. **With `examId`, `institution`, `source` and/or `day`:** the response is **200**
   with the first exam matching every filter, ordered by `id`. `examId` must
   belong to the year in the path. If none matches, the response is **404**. If
   more than one matches, the **lowest `id`** wins; use `day` to pin the desired
   edition.

To select by id alone, use `GET /v1/exams/id/:id` and
`GET /v1/exams/id/:id/questions`. The search is accent/case-insensitive and
requires every query term to exist as a **whole token** in the statement.
Punctuation and hyphens split terms, so `COVID-19` requires both `covid` and
`19`. Both REST and Pages fold subscript digits, so `H₂CO₃` and `H2CO3`
produce the same results. Explicit filters are exact comparisons applied in AND with
the text and are never searched as text. `simulado=true` returns only
multiple-choice questions with a verified answer key and usable alternatives;
`simulado=false` is the explicit complement.

Pagination uses an integer `limit` between 1 and 100 (default 20) and a
nonnegative integer `offset` (default 0). On Pages, `search('')` lists the
catalog. For browsing on REST, use the exam questions endpoint.

The tie-breaker is `id`, not day. In 2011, for example, `?institution=ufrn`
without `day` returns day 2 (id 117); use `&day=1` for day 1 (id 121). Years
without `day = null` and with two or more exams also return **404** without a
filter; provide `institution`/`source` and, if needed, `day`.

### Exam selection by id

In `GET /v1/exams/id/:id/questions`, the path `id` is the authority for the
exam. The selection filters `examId`, `source`, `day` and `institution` are
never silently overwritten: they are accepted only when they describe the same
exam.

- `examId` must equal the path id.
- `source` must equal the exam `source`.
- `day` must equal the exam `day`; exams with `day = null` (ENEM/INEP) do not
  accept `day`.
- `institution` must equal the exam institution slug (`fuvest`, `fgv` or
  `ufrn`). ENEM/INEP has no institution (`institution_id` is `NULL`), so select
  those exams with `source=inep`; `institution=inep` is invalid.

On a conflict the response is **400** with
`{ "error": { "code": "conflicting_filters", "message": "..." } }`. Compatible
filters are accepted, and the question filters (`area`, `subject`, `topic`,
`language`, `phase`, `questionType`, `simulado`) plus pagination still apply
inside the exam. The year route (`/v1/exams/:year/questions`) keeps the
selection rule above.

Examples validated locally:

```powershell
# 2026 has ENEM/INEP (day = null), Fuvest and FGV; without filters ENEM/INEP wins
curl.exe http://localhost:3000/v1/exams/2026
# {"id":20,"year":2026,"day":null,"source":"inep",...}

# The questions route selects the same exam
curl.exe "http://localhost:3000/v1/exams/2026/questions?limit=1"
# first question: examId = 20, externalId = inep:2026:1:espanhol

# FGV 2026.2: institution + source + day identify the edition
curl.exe "http://localhost:3000/v1/exams/2026?institution=fgv&source=fgv&day=2"
# {"id":181,"year":2026,"day":2,"source":"fgv",...}

# 2011 also has ENEM (day = null), even with Fuvest and UFRN in the same year
curl.exe http://localhost:3000/v1/exams/2011
# {"id":15,"year":2011,"day":null,"source":"enem.dev",...}

# UFRN 2011, day 1
curl.exe "http://localhost:3000/v1/exams/2011?institution=ufrn&source=ufrn&day=1"
# {"id":121,"year":2011,"day":1,"source":"ufrn",...}

# Filter matching more than one edition: lowest id wins (day 2, id 117)
curl.exe "http://localhost:3000/v1/exams/2011?institution=ufrn"
# {"id":117,"year":2011,"day":2,"source":"ufrn",...}

# Select by exact id, without relying on the year in the URL
curl.exe "http://localhost:3000/v1/exams/id/181/questions?limit=1"

# Selection filters must be compatible with the exam in the path
curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=fgv&day=2&institution=fgv&limit=1"
# 200: source, day and institution describe the same exam (FGV 2026.2)

curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=inep"
# 400 {"error":{"code":"conflicting_filters","message":"..."}}

# ENEM/INEP has no institution: select it with source=inep
curl.exe "http://localhost:3000/v1/exams/id/20/questions?source=inep&limit=1"
# 200

curl.exe "http://localhost:3000/v1/exams/id/20/questions?institution=inep"
# 400 conflicting_filters
```

`source` accepts `enem.dev`, `inep`, `fuvest`, `fgv` and `ufrn`; `institution`
uses the slug (`fgv`, `ufrn`, `fuvest`). ENEM/INEP has `institution_id = NULL`,
so use `source=inep` — `institution=inep` does not exist. `day` is the
day/edition; ENEM uses `day = null`. On the year route, a filter matching no
exam returns **404**. On the id route, selection filters that conflict with the
exam in the path return **400** `conflicting_filters`. Invalid parameters
return **400**.

Pagination: `limit` defaults to 20, max 100; responses use `{ data, pagination }`. Errors: `{ "error": { "code", "message" } }`.

### Subject and topic

The sources used do not publish `subject`/`topic` per question, so these fields
remain `NULL` and `GET /v1/subjects` returns `200 []`. The source-by-source
analysis, the explicit-mapping backfill and the limitations are in
[`docs/CLASSIFICACOES.md`](docs/CLASSIFICACOES.md). To simulate a mapping:
`pnpm.cmd backfill:classifications -- --dry-run`.

## Quick integration (static dataset)

The GitHub Pages site ships an ES module client and a lightweight search index:

```js
import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

const api = createClient();
const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
const questions = await api.getQuestions(exam.id);
```

The site sends `Access-Control-Allow-Origin: *`. See [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md) for the full guide.

## Legal

Code is MIT. ENEM data follows enem.dev's public-domain statement; official INEP answer keys are used only for verification. Fuvest, UFRN and FGV are published with `license_status = 'incerto'` by explicit decision of the responsible party, who assumed responsibility for use. Image reuse terms are unclear. See `DATA_SOURCES.md` and `docs/LICENCAS.md`.
