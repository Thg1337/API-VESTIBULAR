# Relatório de armazenamento

Gerado em 2026-12-07T16:28:32.800Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 93 |
| Questões (questions) | 7238 |
| Arquivo do banco (data/enem.db) | 19189760 bytes |
| Cache bruto (data/cache/*.json.gz) | 1182335 bytes |
| Imagens no bucket local (WebP) | 411 arquivos, 23362714 bytes |
| Imagens registradas no banco | 409 assets |
| Bytes originais das imagens convertidas | 125828685 bytes |
| Bytes WebP registrados no banco | 23323968 bytes |
| Média de bytes por questão (banco + cache + imagens) | 6042 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 17146985 bytes |
| Gzip (dist-static/*.gz) | 3647898 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP; Fuvest, FGV e UFRN vêm de PDFs oficiais das respectivas bancas.
