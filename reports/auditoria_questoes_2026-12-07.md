# Nota da auditoria de questões — 2026-12-07 (snapshot 16:55)

Snapshot do banco compartilhado: **93 provas, 7.244 questões, 35.908 alternativas, 735 assets**.
O outro chat segue adicionando recortes (FUVEST 2024–2026); os números de assets mudam durante a auditoria.

## FUVEST — estado atual

- **2.916 questões**; **2.232 com gabarito verificado**; **684 sem gabarito** (todas também sem alternativa correta).
- **77 questões com a alternativa correta vazia** no texto.
  - **14 já estão completas por imagem**: as 5 alternativas têm asset próprio (2020 q8/q10/q51/q77, 2022 q31/q61/q69/q76, 2023 q11/q14/q82, 2024 q19/q60/q72).
  - **63 seguem pendentes**; 4 delas são 2025/2026 (em tratamento pelo outro chat).
  - As **59 restantes** são, em sua maioria, 2010–2017 com mapa de glifos quebrado: o enunciado também perdeu variáveis/números, então não basta preencher a alternativa.
- **35/35 gabaritos antigos recuperados e aplicados** a partir dos PDFs oficiais, com alternativa correta textual. **12** precisaram ser reaplicados após a descoberta da numeração compartilhada entre inglês/francês/alemão:
  - 1978 q93: **D** (o gabarito oficial E é da variante alemã/inglesa; a francesa é D).
  - 1979 q91: **B** (`parce qu'`; o E oficial é o inglês `chosen`).
  - 1979 q92: **D** (o C oficial é o inglês `sound`).
  - 1979 q93: **A** (`Ele almoça sempre em casa`; o D oficial é o inglês `Meu vinagre acabou`).
  - 1981 q15: **B** (2 imagens; o D oficial é de outra variante).
  - 1979 q25 e 1983 q95 também foram reconstruídas e reaplicadas (B e A).
- Numerações corrigidas: 1989 q90 (id 4267) e 2019 q48 (id 3937).
- 1989 q90 ganhou o gráfico de solubilidade recortado do impresso (asset próprio) e texto completo.
- 1983 q95: a alternativa A estava vazia; texto recuperado e aplicado.

## Correções textuais aplicadas neste lote

- **2012**: q58, q59, q60, q61, q63 (com figura), q64, q65, q67, q68 e q69 — enunciados e alternativas transcritos do PDF oficial.
- **1984 q10**, **1987 q69** (com figura da torre de destilação), **1987 q70**, **2018 q3** (com esquema dos estuários e gráficos I–III).
- **2023 q73** (com figura do prisma) e **2024 q32/q55/q59**.
- **1978 q91/q93/q95/q97/q98**, **1979 q25/q91/q92/q93/q94**, **1981 q15**, **1982 q96**, **1983 q95**.
- Anteriores: 1977 q18/q87, 1986 q91/q92/q94/q95/q96, 1988 q91, 2019 q48, 1980 q94/q95, 1981 q90/q93–q96, 1979 q68.

## enem.dev

- **6/6 duplicatas exatas corrigidas** nos cadernos oficiais do INEP: ids 118, 516, 855, 983, 987, 2269 (8 alternativas, incluindo o deslocamento da 2021).
- **2 anuladas normalizadas**: ids 167 e 343 com `answer=NULL`, `answer_verified=0` e nenhuma alternativa correta.

## UFRN

- **8507** (2012 dia 2 q10): capa de *Memórias Desmortas de Brás Cubas*, de Pedro Vieira, extraída do PDF oficial, com asset próprio; enunciado limpo e `has_image=1`.

## Imagens

- **1.115/1.115 URLs externas** (`enem.dev`) respondem HTTP 200 com imagem; nenhuma quebrada.
- O risco é a dependência de um único host, não a saúde dos links.
- Os 7 WebP inline locais (q1, q1 espanhol, q5, q44, q56, q65, q129) são legítimos; não são órfãos.

## Integridade

- **0 divergências** `answer` × `is_correct`.
- **0 questões com mais de uma correta**.
- **0 anuladas com resposta ou correta marcada**.
- Todas as 35 alternativas corretas recuperadas têm texto.

## Validação local do lote

- `audit:assets`: **742 referências / 742 arquivos / 0 faltando / 0 não referenciados**.
- `export:static`: **93 provas, 7.244 questões, 35.908 alternativas, 735 assets, 742 imagens**.
- `typecheck`, `lint` e `test`: **61/61 testes passando**.

## Pendente

- **59 questões** com alternativa correta vazia fora de 2025/2026, concentradas em 2010–2017 (fonte com glifos quebrados; enunciado também incompleto). Precisam de transcrição conjunta de enunciado + alternativas.
- 2025/2026: 4 questões em tratamento pelo outro chat.
- Acompanhar CI/Deploy do commit da nota; o lote de banco/assets já foi commitado em `d1bb43d`.
