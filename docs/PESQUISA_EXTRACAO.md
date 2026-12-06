# Pesquisa: bibliotecas existentes para extração de PDF

A busca web integrada falhou com `HTTP 402`; consultei diretamente os registros oficiais npm/PyPI e os READMEs publicados nesses registros.

## Opções avaliadas (versões lidas nos registros)

| Biblioteca | Versão real | Licença | Formatos/API úteis | Aplicação aqui? |
|---|---|---|---|---|
| `pdfjs-dist` | 6.5.438 (já instalada) | Apache-2.0 | `getDocument`, `getTextContent` com posições; já usada nos gabaritos do INEP | **Manter** — já funciona e evita nova dependência |
| `pdf-parse` | 2.4.5 | Apache-2.0 | TypeScript, texto/imagens/tabelas; depende de `pdfjs-dist@5.4.296` e `@napi-rs/canvas` (~21 MB descompactado); Node `>=22.3` | **Não adotar**: duplicaria o pdfjs e aumentaria o disco sem ganho sobre o que já usamos |
| `pdfplumber` | 0.11.11 | MIT | `extract_words()`, `extract_text(layout=True)`, `extract_tables()`/`.find_tables()`, `char` com `x0/top/doctop`, `crop()`, depuração visual; funciona com PDFs gerados por máquina (não escaneados); Python `>=3.8`, testado até 3.14 | **Adotar na V1 da Fuvest**, se autorizado: pinned em `tools/pdf-ingest/requirements.txt`, para provas de 1ª/2ª fase com colunas/tabelas |
| `PyMuPDF` | 2.2 | **AGPL-3.0** (ou comercial) | Muito rápido, `get_text("dict")`, `find_tables()`, `to_markdown()`, `to_json()`, OCR opcional; dependências pesadas (`onnxruntime`, `pymupdf-layout`) | **Adotado apenas na ferramenta local UFRN** (`extract_ufrn.py`) por causa do layout em colunas; não é dependência da API. Licença AGPL continua exigindo revisão antes de redistribuir o repositório |
| `pypdf` | 7.2.0 | BSD-3-Clause | Texto simples, metadados, páginas | Usado apenas em verificação pontual; **não** é base do pipeline (sem coordenadas/tabelas) |

## Como aplicar sem criar features inventadas

1. **ENEP (já entregue):** manter `src/ingest/gabarito.ts` com `pdfjs-dist`. Os gabaritos oficiais são PDFs de uma página com texto selecionável; o parser real já lida com colunas inglês/espanhol, números quebrados (`12 1`) e "Anulado". Trocar por outra biblioteca agora não agregaria valor.
2. **Fuvest V1 (após decisão legal):** criar `tools/pdf-ingest/` com um script Python isolado, `requirements.txt` fixando `pdfplumber==0.11.11`, e:
   - `extract_words()` para reconstruir enunciados e alternativas com coordenadas;
   - `extract_tables()` / `.find_tables()` para os gabaritos da 1ª fase;
   - `page.chars` (`x0`, `top`, `doctop`) para separar duas colunas e detectar quebras de página;
   - `page.images` apenas para localizar figuras; gerar recorte/imagem e converter com o pipeline WebP existente;
   - **não fazer OCR**: PDF escaneado → parar e avisar (regra do adendo).
   - `extraction_confidence` baixo quando o parse for duvidoso, e relatório `reports/fuvest_<ano>.md`.
3. **Imagens:** manter `sharp` (já verificado) para WebP; `pdfplumber` só indica a posição da imagem no PDF, não reconstrói o conteúdo (conforme o próprio README).
4. **Espaço:** `pdfplumber` será instalado em um venv isolado dentro de `E:` e usado por invocação pontual; não entra em `package.json`. Nada disso será executado antes da autorização legal da Fuvest.

## Fontes consultadas

- `https://registry.npmjs.org/pdf-parse/latest`
- `https://pypi.org/pypi/pdfplumber/json`
- `https://pypi.org/pypi/PyMuPDF/json`
- `https://pypi.org/project/pypdf/` (consulta anterior via `pip index versions pypdf`, versão 7.2.0)
