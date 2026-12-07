# Relatório de armazenamento

Gerado em 2026-12-07T05:59:12.195Z.

## Dados

| Métrica | Valor |
|---|---|
| Provas (exams) | 93 |
| Questões (questions) | 7233 |
| Arquivo do banco (data/enem.db) | 18882560 bytes |
| Cache bruto (data/cache/*.json.gz) | 1182335 bytes |
| Imagens no bucket local (WebP) | 163 arquivos, 17308730 bytes |
| Imagens registradas no banco | 161 assets |
| Bytes originais das imagens convertidas | 76034708 bytes |
| Bytes WebP registrados no banco | 17269984 bytes |
| Média de bytes por questão (banco + cache + imagens) | 5167 bytes |

## Export estático

| Formato | Tamanho |
|---|---|
| JSON (dist-static/*.json) | 17005270 bytes |
| Gzip (dist-static/*.gz) | 3622891 bytes |

## Observações

- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.
- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.
- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.
- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP; Fuvest, FGV e UFRN vêm de PDFs oficiais das respectivas bancas.
