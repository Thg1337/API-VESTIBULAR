# Relatório de armazenamento

Gerado em 2026-12-06T20:52:41.743Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 18 |
| Questões (questions) | 3285 |
| Arquivo do banco (data/enem.db) | 16519168 bytes |
| Cache bruto (data/cache/*.json.gz) | 1182335 bytes |
| Imagens no bucket local (WebP) | 0 arquivos, 38746 bytes |
| Bytes originais das imagens convertidas | 0 bytes |
| Bytes WebP registrados no banco | 0 bytes |
| Média de bytes por questão (banco + cache + imagens) | 5400 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 7226073 bytes |
| Gzip (dist-static/*.gz) | 1557391 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP.
