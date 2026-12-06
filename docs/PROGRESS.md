# Memória de trabalho — API ENEM (open-source)

Atualizado em: 2026-12-06

## (a) Fase atual

**Fase 0 — Leitura e planejamento: CONCLUÍDA em 2026-12-06.** Aguardando o "aprovado" do usuário para iniciar a Fase 1. Nenhuma linha de código de produto foi escrita; apenas `docs/PROGRESS.md` e `docs/API_NOTES.md`.

Arquivos entregues na Fase 0: `docs/API_NOTES.md` (spec real, exemplos reais de cada endpoint, limites, divergências e plano final), `docs/PROGRESS.md` (esta memória).

Espaço medido ao fim da Fase 0: `du -sh .` → `24K`; `du -sh node_modules data` → falhou com "cannot access 'node_modules': No such file or directory" e "cannot access 'data': No such file or directory" (pastas ainda não existem, pois não há código de produto).

Ordem de trabalho acordada pelo usuário:
1. ENEM (prompt principal) é prioridade: Fases 0 → 5.
2. Adendo de vestibulares (Fuvest → Unicamp → Unesp → ...) **só começa depois que a Fase 4 do ENEM for aprovada**. Dentro do adendo: V0 (páginas oficiais + docs/LICENCAS.md + docs/FONTES_<banca>.md, parar e perguntar) → V1 (migration + 1 prova + 5 questões para revisão) → V2 (escalar anos após "aprovado").

## (b) Decisões tomadas e por quê

- `pnpm` + Node 20, conforme exigido no prompt principal. **Divergência aceita pelo usuário em 2026-12-06:** usar o Node v24.22.3 já instalado (opção B), documentando o desvio da spec; o usuário autorizou `corepack enable` + PATH do usuário (opção A).
- **Framework: Hono** (decidido pelo usuário em 2026-12-06).
- **Destino de imagens em dev/testes: pasta local** (decidido pelo usuário em 2026-12-06); R2/B2 seguem configuráveis via `.env` para produção, sempre com `--confirm`.
- Nada de autenticação, endpoints de escrita, frontend ou Docker (fora de escopo).
- Nenhum dado/texto do enemhubAPI será commitado, servido ou copiado para testes; a amostra serve apenas de inspiração de formato/taxonomia.
- Nenhuma credencial em código; segredos apenas em `.env` (no `.gitignore`), `.env.example` sem valores.
- Bancas de vestibular começam com `publish = false`; alterar só com autorização explícita "liberado para <banca>" do usuário.
- Não adivinhar URLs de PDF nem termos de uso; se não ler, marcar INCERTO e perguntar.
- Fonte de conteúdo ENEM: API pública `https://api.enem.dev/v1` (sem auth, com rate limit). Código GPL-2.0 deles: consumir API, não copiar código.
- Gabaritos oficiais INEP (gov.br) são a Fonte C; divergência → `answer_verified = false` + `reports/divergencias.md`, sem "corrigir" gabarito.
- **Fonte A descoberta na Fase 0:** a spec real está em `GET https://api.enem.dev/v1` (OpenAPI 3.0.3), não em `/openapi.json` (404 em 4 URLs testadas). Anos disponíveis: 2009–2023; **2024 retorna 404**. Ver detalhes em `docs/API_NOTES.md`.
- **Estratégia de ingestão escolhida:** não usar `offset` da fonte (paginação instável: 49+51+51+30=181 itens para `total=183`, com duplicatas nas bordas). Usar `GET /exams/{year}` como lista canônica de `(index, language)` e buscar cada questão individualmente; um `.json.gz` por prova com o bruto agregado; checkpoint por questão.
- **Chave única de `questions`:** o índice se repete entre `espanhol`/`ingles` com gabaritos diferentes (q1/2023: A em espanhol, B em inglês). Usar `(exam_id, index, language)`, com `language NULL` normalizado para `''` na prática (SQLite UNIQUE trata NULL como distinto). Decisão a implementar/validar na Fase 1.
- **Mapeamento de `discipline`:** fonte usa `ciencias-humanas`/`ciencias-natureza`; contrato usa `humanas`/`natureza`. `subject`, `topic` e `day` não existem na fonte → `NULL`.
- **Imagens da enem.dev:** robots.txt permite (`Allow: /`), site afirma dados de domínio público, mas **não encontrei termos específicos sobre reuso de imagens** → "ponto a confirmar" no README e `--dry-run` por padrão.

## (c) Comandos úteis

Ambiente investigado em 2026-12-06 (PowerShell, `D:\API`, vazio):

| Comando | Resultado real |
|---|---|
| `node -v` | FALHOU: "The term 'node' is not recognized..." |
| `pnpm -v` | FALHOU: "The term 'pnpm' is not recognized..." |
| `git --version` | FALHOU: "The term 'git' is not recognized..." |
| `python --version` | FALHOU: "Python was not found; run without arguments to install from the Microsoft Store..." |
| `Get-Command du` | MISSING |
| `Get-Command bash` | MISSING |
| `wsl --status` | FALHOU: subsystema do Windows para Linux não está instalado |
| `Get-PSDrive C` | Used 72.532.328.448 / Free 54.624.284.672 bytes |
| `Get-PSDrive D` | Used 753.411.026.944 / Free 246.792.060.928 bytes |
| `C:\Users\thg\AppData\Local\pnpm` | existe, vazio |
| `D:\Program Files\nodejs\node.exe` | ENCONTRADO, mas **v24.22.3** (não é Node 20) |
| `D:\Program Files\Git\cmd\git.exe` | ENCONTRADO: `git version 2.56.1.windows.1` |
| `D:\Program Files\nodejs\corepack.cmd pnpm --version` | funcionou: baixou e reportou **12.26.0** (internet acessível ao registro) |
| `where.exe /R "D:\Program Files" node.exe` | só `D:\Program Files\nodejs\node.exe` |
| `where.exe /R "C:\Program Files" node.exe` | apenas runtime interno do OpenAI Codex (v26), fora de uso |

Node/pnpm/git existem, mas não estavam no `PATH`: `node -v`, `pnpm -v` e `git --version` falhavam em uma sessão nova. Corrigido em 2026-12-06: PATH do usuário passou a conter `D:\Program Files\nodejs` e `D:\Program Files\Git\cmd`; `corepack enable` criou `pnpm`, `pnpm.CMD` e `pnpm.ps1` (a primeira tentativa falhou com `Internal Error: not found: corepack` porque a sessão ainda não tinha o diretório do Node no PATH; corrigido prefixando o PATH).

Verificação final real: `node -v` → v24.22.3; `pnpm.cmd -v` → 12.26.0; `git --version` → 2.56.1.windows.1; `& 'D:\Program Files\Git\usr\bin\du.exe' --version` → du (GNU coreutils) 8.32.

**Ajustes de ambiente para os comandos do projeto (documentados, sem mudança extra no sistema):**
- No PowerShell, usar `pnpm.cmd` em vez de `pnpm`: o `pnpm.ps1` é bloqueado pela política de execução (`PSSecurityException`).
- `du` não está no PATH; usar `& 'D:\Program Files\Git\usr\bin\du.exe' -sh ...`.

Comandos a usar quando o ambiente estiver pronto:
- `pnpm install`, `pnpm dev`, `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm db:migrate`, `pnpm export:static`, `pnpm clean:cache`
- `pnpm view <pacote> version` antes de adicionar qualquer dependência (regra anti-erro 2)
- Medição de espaço exigida: `du -sh .` e `du -sh node_modules data` (no Windows, precisa de GNU `du` — ex.: Git for Windows — ou equivalente PowerShell a ser acordado)

## (d) Problemas em aberto

1. **RESOLVIDO (Fase 0):** divergência de versão do Node — o usuário escolheu usar o v24.22.3 instalado e documentar o desvio da spec "Node 20".
2. **RESOLVIDO (Fase 0):** PATH/shims — `corepack enable` + PATH do usuário autorizados e executados; confirmado `du (GNU coreutils) 8.32` em `D:\Program Files\Git\usr\bin\du.exe`.
3. **Python real** (para o adendo de PDFs) está em `D:\Python314\versions\cpython-3.14.10-windows-x86_64-none`, fora do PATH; só será necessário depois da Fase 4 do ENEM.
4. **Gabaritos INEP:** definir na Fase 2 como obter/comparar (download automático dos PDFs oficiais, arquivos fornecidos pelo usuário ou adiar).
5. **Termos de reuso de imagens da enem.dev:** Fase 0 não encontrou termos específicos → registrar "ponto a confirmar" no README e manter `--dry-run` por padrão; se o usuário tiver fonte oficial, fornecer.
6. **Ano substituto de 2024:** a fonte só tem até 2023 (404 para 2024), mas o critério de aceite da Fase 2 pede "2023 e 2024". Perguntar ao usuário qual ano usar no lugar de 2024 (sugestão: 2022) **antes** da Fase 2.
7. **Questões anuladas:** não apareceram nas 181 questões de 2023 analisadas; verificar 2009–2022 na Fase 2 antes de implementar `status='anulada'`.
8. **Qualidade dos dados da fonte:** questões 34 e 174 ausentes em 2023; `context` com `broken-image.svg` e trechos em cirílico (`ТЕХТО II`) em questões reais. Não reescrever: registrar em relatórios.
9. **Pendência de Fase 1:** confirmar tipos/exports reais de Hono, Zod, Drizzle, better-sqlite3, Vitest, sharp e @aws-sdk/client-s3 via `pnpm view <pacote> version` antes de fixar versões.
