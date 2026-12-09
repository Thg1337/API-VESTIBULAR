# Nota da auditoria de questões — 2026-12-07 (snapshot 16:55)

> **Atualização 2026-12-09 (estado local; lote Fuvest 1999–2004 ainda não publicado):** o banco está em **93 provas, 7.451 questões, 36.943 alternativas, 2.943 assets e 2.931 WebP**; o export tem **7.287 questões no filtro `simulado`**. A Fuvest fechou **3.100 questões, 3 anuladas, 2.983 com gabarito verificado e 114 não anuladas sem gabarito** (105 de 1977 e 9 de 1985). As 52 lacunas de 1999–2004 foram recuperadas (51 inserções e o reparo da q90 de 1999 d2 para q7). Os blocos de 2026-12-08 abaixo permanecem como histórico.
>
> **Atualização 2026-12-08 (fechamento):** o banco está em **93 provas, 7.340 questões, 36.388 alternativas, 869 assets e 876 WebP**; o export tem **5.153 questões no filtro `simulado`**. A Fuvest fechou **3.012 questões, 3 anuladas, 2.890 com gabarito verificado e 119 não anuladas sem gabarito** (1977, 1985, 1993 e 1995), com **0** alternativas corretas vazias sem imagem, **0** divergências `answer` × `is_correct` e **0** questões com `number=0`. As 98 questões novas (ids 9502–9599), a 2002 d2 em 80/80, a q72 de 2001 e a remoção dos fragmentos `q0` estão detalhadas em `reports/fuvest_conferencia_2026-12-07.md`. O restante desta nota é o snapshot histórico de 2026-12-07.

Snapshot do banco compartilhado: **93 provas, 7.244 questões, 35.908 alternativas, 797 assets**.
O outro chat segue adicionando recortes (FUVEST 2024–2026); os números de assets mudam durante a auditoria.

## FUVEST — estado atual

- **2.916 questões**; **2.232 com gabarito verificado**; **684 sem gabarito** (todas também sem alternativa correta).
- **22 questões com a alternativa correta vazia no texto**, todas completas por imagem (asset próprio por letra): 2019 q3/q35/q41/q44/q49/q56, 2020 q8/q10/q51/q77, 2022 q31/q61/q69/q76, 2023 q11/q14/q82, 2024 q19/q60/q72, 2025 q60/q69.
  - **0 pendentes sem asset**: toda alternativa correta vazia tem imagem correspondente; nenhuma questão quebrada por falta de texto.
  - O lote 2010–2017 e 2019 foi fechado por transcrição visual do PDF oficial (enunciado + alternativas), com recortes das figuras.
  - As 2 restantes de 2025 seguem em tratamento pelo outro chat.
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

- **2010**: q71, q72 (com figura), q73, q77, q79 e q80 — enunciado e 5 alternativas.
- **2011**: q21, q22 e q24 (com figuras), q23, q25 e q27.
- **2013**: q25 e q31.
- **2014**: q36, q37, q38, q39 (com figura), q42, q43, q45, q46 (com figura) e q48.
- **2015**: q45 (com figura), q46, q48 (com figura), q49 (com figura), q50 e q51.
- **2016**: q2–q10, q25 (com figura), q28 e q68 (com gráfico).
- **2017**: q81 (com figura), q82, q83, q84 (com figura) e q85 (com figura).
- **2019**: q3 (5 gráficos), q9, q20 (circuito), q35 (estruturas), q41 (5 gráficos), q44 (polímeros), q49 (5 gráficos), q54, q55 e q56 (5 dispersões) — enunciados e alternativas visuais com recorte próprio.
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

- `audit:assets`: **804 referências / 804 arquivos / 0 faltando / 0 não referenciados**.
- `export:static`: **93 provas, 7.244 questões, 35.908 alternativas, 797 assets, 804 imagens**.
- `typecheck`, `lint` e `test`: **80/80 testes passando**.

## Pendente

- **0 questões** com alternativa correta vazia e sem imagem de apoio. As 22 restantes são todas image-based (asset por letra).
- 2025 q60/q69: em tratamento pelo outro chat.
- Reexecutar `audit:assets`, `export:static`, `typecheck`, `lint` e `test` antes de commitar o novo lote de banco/assets.
