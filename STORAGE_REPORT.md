# Relatório de armazenamento

Gerado em 2026-12-06T15:12:09.210Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 10 |
| Questões (questions) | 1830 |
| Arquivo do banco (data/enem.db) | 5545984 bytes |
| Cache bruto (data/cache/*.json.gz) | 786193 bytes |
| Imagens no bucket local (WebP) | 2 arquivos, 38746 bytes |
| Bytes originais das imagens convertidas | 175272 bytes |
| Bytes WebP registrados no banco | 38746 bytes |
| Média de bytes por questão (banco + cache + imagens) | 3481 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 851524 bytes |
| Gzip (dist-static/*.gz) | 182576 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- Anos indisponíveis na Fonte A (2024 em diante) não são ingeridos.
