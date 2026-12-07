# Relatório de armazenamento

Gerado em 2026-12-07T21:07:16.729Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 93 |
| Questões (questions) | 7244 |
| Arquivo do banco (data/enem.db) | 20246528 bytes |
| Cache bruto (data/cache/*.json.gz) | 1182335 bytes |
| Imagens no bucket local (WebP) | 804 arquivos, 35527194 bytes |
| Imagens registradas no banco | 797 assets |
| Bytes originais das imagens convertidas | 775346666 bytes |
| Bytes WebP registrados no banco | 34832308 bytes |
| Média de bytes por questão (banco + cache + imagens) | 7863 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 22333264 bytes |
| Gzip (dist-static/*.gz) | 4915372 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP; Fuvest, FGV e UFRN vêm de PDFs oficiais das respectivas bancas.
