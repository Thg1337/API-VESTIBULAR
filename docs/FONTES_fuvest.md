# Fontes oficiais — Fuvest (V0, sem downloads)

Páginas oficiais lidas (URLs reais, descobertas a partir de `https://www.fuvest.br`):

- `https://www.fuvest.br/acervo/`
- `https://www.fuvest.br/acervo-vestibular/` — índice de anos de 1977 a 2026
- `https://www.fuvest.br/acervo-vestibular-2026/` — exemplo de página anual com PDFs
- `https://www.fuvest.br/politica-de-privacidade/`
- `https://www.fuvest.br/robots.txt`

## PDFs listados na página oficial de 2026 (exemplo real, **não baixados**)

1ª fase:

- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V1.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V2.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V3.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V4.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-gabarito.pdf`

2ª fase:

- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia1-prova.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia1-respostas-esperadas.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia1-abordagem-esperada-redacao.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-prova.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-matematica.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-fisica.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-quimica.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-biologia.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-historia.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-geografia.pdf`

## Situação

- `docs/LICENCAS.md` conclui **INCERTO** para a Fuvest.
- **Aguardando autorização/decisão do usuário antes de baixar qualquer PDF** (regra do adendo).
- Quando autorizado: começar por **um único ano**, processar um PDF por vez em `data/tmp`, extrair texto/imagens em memória, gravar no banco e apagar o PDF. `publish = false` até autorização explícita "liberado para Fuvest".
- A Fuvest 1ª fase costuma ter 5 alternativas, mas isso **será confirmado no PDF real**; nada será assumido.
