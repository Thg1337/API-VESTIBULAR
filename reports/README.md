# Relatórios

Os arquivos deste diretório documentam a cobertura do acervo, as auditorias de
dados e as decisões tomadas durante a importação. Eles são evidência de
procedência, não documentação de uso da API.

## Relatórios versionados

### Cobertura

| Relatório | Conteúdo |
|---|---|
| [`fuvest_cobertura.md`](fuvest_cobertura.md) | Cobertura da Fuvest por ano e dia. |
| [`fgv_cobertura.md`](fgv_cobertura.md) | Cobertura da FGV por edição. |
| [`ufrn_cobertura.md`](ufrn_cobertura.md) | Cobertura da UFRN por ano e dia. |

### Auditorias de dados

| Relatório | Conteúdo |
|---|---|
| [`auditoria_questoes_2026-12-07.md`](auditoria_questoes_2026-12-07.md) | Auditoria de questões e gabaritos. |
| [`auditoria_correcao_2026-12-08.md`](auditoria_correcao_2026-12-08.md) | Correções aplicadas após a auditoria. |
| [`reauditoria_2026-12-08.md`](reauditoria_2026-12-08.md) | Reauditoria do lote. |
| [`fechamento_lacunas_2026-12-09.md`](fechamento_lacunas_2026-12-09.md) | Fechamento das lacunas do ENEM. |
| [`fuvest_conferencia_2026-12-07.md`](fuvest_conferencia_2026-12-07.md) | Conferência de questões da Fuvest. |
| [`fuvest_lacunas_1999_2004_2026-12-09.md`](fuvest_lacunas_1999_2004_2026-12-09.md) | Lacunas da Fuvest 1999–2004. |
| [`fuvest_1999_2004_recuperacao_2026-12-09.md`](fuvest_1999_2004_recuperacao_2026-12-09.md) | Recuperação das questões de 1999–2004. |
| [`fuvest_alternativas_vazias_2026-12-09.md`](fuvest_alternativas_vazias_2026-12-09.md) | Fechamento das 82 alternativas vazias. |
| [`fuvest_gabaritos_antigos_2026-12-08.md`](fuvest_gabaritos_antigos_2026-12-08.md) | Gabaritos oficiais antigos. |
| [`fuvest_ocr.md`](fuvest_ocr.md) | Resultados de OCR da Fuvest. |
| [`fuvest_dia1_recuperado.md`](fuvest_dia1_recuperado.md) | Recuperação do dia 1 da Fuvest. |
| [`ufrn_revisao.md`](ufrn_revisao.md) | Revisão das questões da UFRN. |
| [`divergencias.md`](divergencias.md) | Divergências entre fontes e gabaritos oficiais. |
| [`invalidas.md`](invalidas.md) | Questões rejeitadas na validação. |
| [`inep_2024_2026.md`](inep_2024_2026.md) | Particularidades do lote INEP 2024–2026. |

### Imagens e busca

| Relatório | Conteúdo |
|---|---|
| [`alternativas_imagem.md`](alternativas_imagem.md) | Inventário de alternativas com imagem. |
| [`enem_imagens_2024_2026.md`](enem_imagens_2024_2026.md) | Auditoria das imagens do ENEM 2024–2026. |
| [`imagens_correcoes_2026_12.md`](imagens_correcoes_2026_12.md) | Correções de recortes e assets. |
| [`busca_paridade_agent.md`](busca_paridade_agent.md) | Paridade entre a busca REST e a busca estática. |
| [`backfill-classifications.md`](backfill-classifications.md) | Backfill de classificações por mapping explícito. |
| [`fontes_enem_historico_2026-12-08.md`](fontes_enem_historico_2026-12-08.md) | Pesquisa de fontes históricas do ENEM. |

### CSV

- [`fuvest_sem_gabarito.csv`](fuvest_sem_gabarito.csv) — questões não anuladas sem chave oficial;
- [`fuvest_alternativa_correta_vazia.csv`](fuvest_alternativa_correta_vazia.csv) — alternativa correta vazia;
- [`fuvest_questoes_ausentes.csv`](fuvest_questoes_ausentes.csv) — questões ausentes;
- [`fuvest_questoes_recuperadas_20261208.csv`](fuvest_questoes_recuperadas_20261208.csv) — questões recuperadas.

## Relatórios locais

Os relatórios por ano, edição ou exame são gerados pelos comandos de importação e
não são versionados. Exemplos:

- `reports/fuvest_<ano>.md`
- `reports/fgv_<ano>_<edição>.md`
- `reports/ufrn_<ano>.md`

Para recriar os consolidados:

```powershell
pnpm.cmd ingest
pnpm.cmd import:inep
pnpm.cmd fuvest:import
pnpm.cmd fgv:import
pnpm.cmd ufrn:import
pnpm.cmd reports:rebuild
```
