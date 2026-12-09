# Relatório de armazenamento

Gerado em 2026-12-09T01:31:25.890Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 93 |
| Questões (questions) | 7400 |
| Arquivo do banco (data/enem.db) | 21417984 bytes |
| Cache bruto (data/cache/*.json.gz) | 1182335 bytes |
| Imagens no bucket local (WebP) | 2881 arquivos, 55062624 bytes |
| Imagens registradas no banco | 2893 assets |
| Bytes originais das imagens convertidas | 864875232 bytes |
| Bytes WebP registrados no banco | 55228066 bytes |
| Média de bytes por questão (banco + cache + imagens) | 10495 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 19223556 bytes |
| Gzip (dist-static/*.gz) | 4568051 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP; Fuvest, FGV e UFRN vêm de PDFs oficiais das respectivas bancas.
