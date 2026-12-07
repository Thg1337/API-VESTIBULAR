# Relatório de armazenamento

Gerado em 2026-12-07T17:01:02.092Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 93 |
| Questões (questions) | 7244 |
| Arquivo do banco (data/enem.db) | 20115456 bytes |
| Cache bruto (data/cache/*.json.gz) | 1182335 bytes |
| Imagens no bucket local (WebP) | 421 arquivos, 23427004 bytes |
| Imagens registradas no banco | 419 assets |
| Bytes originais das imagens convertidas | 126363055 bytes |
| Bytes WebP registrados no banco | 23388258 bytes |
| Média de bytes por questão (banco + cache + imagens) | 6174 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 17175530 bytes |
| Gzip (dist-static/*.gz) | 3652043 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP; Fuvest, FGV e UFRN vêm de PDFs oficiais das respectivas bancas.
