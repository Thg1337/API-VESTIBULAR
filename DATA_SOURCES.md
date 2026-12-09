# Fontes de dados

## Fonte A — conteúdo das questões (enem.dev)

- API pública: `https://api.enem.dev/v1`, sem autenticação.
- Spec real: `GET https://api.enem.dev/v1` (OpenAPI 3.0.3). Documentação: `https://docs.enem.dev`.
- Anos disponíveis: **2009 a 2023**. `GET /exams/2024` responde 404 (verificado).
- Código do projeto deles: **GPL-2.0** (`https://github.com/yunger7/enem-api`). **Não copiamos código**: apenas consumimos a API pública.
- O site afirma que os dados são públicos/domínio público (Art. 8º da Lei 9.610/1998). Detalhes e exemplos reais em `docs/API_NOTES.md`.

### Classificação por questão

A API entrega `discipline` (área), não `subject`/`topic`. As demais fontes
usadas (INEP, FGV, Fuvest e UFRN) também não publicam disciplina/tópico por
questão. Por isso esses campos permanecem `NULL` e `/v1/subjects` retorna
`[]`; o mecanismo para aplicar um mapping oficial posterior está em
`docs/CLASSIFICACOES.md`.

### Imagens

As imagens vêm de URLs `https://enem.dev/...` e `https://enem.dev/broken-image.svg`. O `robots.txt` permite acesso (`Allow: /`), mas **não encontrei termos específicos que autorizem explicitamente a redistribuição das imagens**. Tratamos isso como **ponto a confirmar**: o processamento de imagens roda em `--dry-run` por padrão; só use `pnpm images:confirm` depois de confirmar os termos.

## Fonte A2 — conteúdo 2024–2026 (INEP)

A enem.dev encerra em 2023. Por decisão do usuário, os anos 2024, 2025 e 2026 vieram dos **PDFs oficiais do INEP** (provas em versão "Leitor de tela NVDA" e gabaritos do mesmo caderno), lidos na página `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos`. URLs exatas e particularidades de formato em `docs/API_NOTES.md`. Extração com `pdfplumber@0.11.11` em venv isolado, sem OCR; PDFs processados um por vez e apagados. Questões sem gabarito oficial são reportadas, nunca preenchidas por palpite.

## Fonte B — apenas referência de formato (enemhubAPI)

- Amostra: `https://platform.enemhub.com.br/amostra-dataset.jsonl` (200 questões).
- Uso exclusivo como inspiração de organização de campos (enunciado, alternativas com flag de correta, matéria/assunto) e taxonomia.
- **Proibido e não feito**: commitar a amostra, servir esses dados, raspar o site, copiar texto de questão ou usar a amostra em testes. Nenhum texto dessa fonte está neste repositório.

## Fonte C — verificação de gabaritos (INEP)

- Página oficial: `https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos`.
- PDFs oficiais de prova e gabarito por ano/caderno, descobertos nessa página. URLs e particularidades em `docs/API_NOTES.md`.
- Divergências são **reportadas**, nunca corrigidas: `reports/divergencias.md`. Questões anuladas oficialmente recebem `status = 'anulada'`, mantendo o gabarito original da Fonte A.

## Licenças

- Código deste repositório: **MIT** (`LICENSE`).
- Código da enem.dev: **GPL-2.0** — não reutilizado.
- Dados do ENEM: conforme a declaração pública da enem.dev; verifique antes de redistribuir imagens.

## Vestibulares (adendo)

Estão publicadas quatro bancas: **ENEM** (18 provas/3.319 questões), **Fuvest** (3.104 questões/57 exames-dia), **UFRN** (312/6) e **FGV** (720/12). As três bancas de vestibular foram publicadas em 2026-12-06 por decisão explícita do responsável, que assumiu a responsabilidade pelo uso; todas mantêm `license_status = 'incerto'` e `publish = 1`, com histórico em `docs/LICENCAS.md`. A FGV tem 2026.1 com gabarito preliminar, 3 questões anuladas e 78 imagens. Unicamp e UERJ estão bloqueadas por `robots.txt`; Unesp e as demais seguem sem download até decisão/autorização.
