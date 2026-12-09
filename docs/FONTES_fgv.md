# Fontes oficiais — FGV (Vestibular Unificado)

## Páginas e condições

- Portal: `https://vestibular.fgv.br/`
- Página oficial de provas e gabaritos: `https://vestibular.fgv.br/provas-gabaritos`
- Recorte usado para Administração de Empresas (SP): `https://vestibular.fgv.br/provas-gabaritos?nid=48&field_formas_ingresso_target_id=1152`
- `robots.txt`: `https://vestibular.fgv.br/robots.txt`, lido em 2026-12-06. Não bloqueia as páginas de provas/gabaritos nem os arquivos em `/sites/default/files`.
- Licença: **INCERTO**. Não foi localizado termo oficial de reuso; o rodapé do site informa “© 2026 FGV. Todos os direitos reservados.”
- Estado no banco: `publish = 1`, `license_status = 'incerto'` e `review_status = 'revisar'`. **Publicada na API em 2026-12-06 por autorização explícita do responsável**, que assumiu a responsabilidade pelo uso; a revisão permanece pendente por decisão explícita.
- A API expõe `GET /v1/exams/:year?institution=fgv` e `GET /v1/exams/:year/questions?institution=fgv`. Anos com várias provas exigem `institution`, `source` ou `day`.
- Nenhum PDF de banca permanece em disco: cada arquivo é processado uma vez e apagado.

## Cobertura local (2026-12-06)

| edição | day | versão | questões | gabarito | anuladas | imagens |
|---|---|---|---|---|---|---|
| 2027.1 | 1 | T01 | 60 | 59 | 1 | 7 |
| 2026.2 | 2 | T01 | 60 | 58 | 2 | 8 |
| 2026.1 | 1 | T01 | 60 | 60 | 0 | 6 |
| 2025.2 | 2 | Tipo 1 | 60 | 60 | 0 | 5 |
| 2025.1 | 1 | A101 - Tipo 1 | 60 | 60 | 0 | 4 |
| 2024.2 | 2 | A | 60 | 60 | 0 | 4 |
| 2024.1 | 1 | A | 60 | 60 | 0 | 11 |
| 2023.2 | 2 | A | 60 | 60 | 0 | 3 |
| 2023.1 | 1 | unificado | 60 | 60 | 0 | 8 |
| 2022.1 | 1 | unificado — Bloco 2 + Bloco 4 (versão -me) | 60 | 60 | 0 | 6 |
| 2022.2 | 2 | unificado — Bloco 2 + Bloco 4 | 60 | 60 | 0 | 9 |
| 2021.1 | 1 | unificado — Blocos 1 e 3 | 60 | 60 | 0 | 7 |

**Total: 720 questões em 12 edições; 717 com gabarito; 3 anuladas; 78 com imagem.**

As edições com questão anulada são 2027.1 (q10) e 2026.2 (q19 e q53). Todas as edições têm cobertura integral de 1 a 60, sem lacunas de numeração.

## Edições importadas

### 2027.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2026-10/materiais/rm-t01.zip
- Versão importada: T01; 24 páginas de prova objetiva.
- SHA-256 do PDF: `cdaee937671df3833a2031a629d23c158197a3151637f0c2e69c7c5887dbd702`
- PDF(s) processado(s): `T2OBJ-T01.pdf`
- Gabarito: `https://vestibular.fgv.br/sites/default/files/2026-11/materiais/vestibular-fgv-unificado-2027.1_gabarito_definitivo_prova18-10-26_0.pdf`
- Situação do gabarito: **definitivo**.
- SHA-256 do gabarito: `a221284858c1cd08adfb8a2cacfe2be05989c69e4e9665dbfe2e8f777abaa753`.
- Respostas oficiais: `DCBACDEBD*BBEEBBDECDCAAACEEACBDEBEACCADBEABCDDAECCDCEEEDBBCA`
- Imagens anexadas: q16 (tirinha de Caco Galhardo); q46 (publicação da conta @thenews.cc); q48 (foto de Maria da Penha); q54 (duas fotografias da Praça dos Três Poderes); q57 (pirâmide demográfica do Japão); q59 (dois gráficos da matriz energética da UE); q60 (mapa do Cinturão de Fogo do Pacífico).
- O ZIP oficial também contém T2OBJ-T02 a T2OBJ-T04 (mesma prova em outras ordens). Apenas a versão T01 foi importada para não duplicar questões.
- O RM-T01.pdf é discursivo (redação e 8 questões de matemática) e ficou fora do escopo de múltipla escolha.
- Transcrições curadas conferidas no PDF: q5 (símbolo de grau), q10 (expoente x²) e q12 (fração da fórmula do efeito Doppler).

### 2026.2

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2026-06/materiais/rm-t01_0.zip
- Versão importada: T01; 20 páginas de prova objetiva.
- SHA-256 do PDF: `ab41e2e7795bc63f92ebba68df4c0306b96def95496e4aa0571c9e1d15d95def`
- PDF(s) processado(s): `T2OBJ-T01.pdf`
- Gabarito: `Vestibular FGV 2026.2_Gabaritos DEFINITIVO.pdf`
- Situação do gabarito: **definitivo**.
- SHA-256 do gabarito: `50ffa3297e6311aa47f4d4a70f1604714af4e65d3e1119c8ba7cad75fbe35eb2`.
- Respostas oficiais: `EDCDBAACEBCCCBEDBB*DABADCEBDBCBADDECAEBCEBCADEDABBCB*CECBDAE`
- Imagens anexadas: q30 (cartum de Caco Galhardo (Bicudinho)); q35 (retrato de Franz Liszt); q36 (caricatura de Franz Liszt ao piano); q38 (fotografia de um casal em uma sala); q44 (ilustração de uma cena histórica); q46 (fila de tuk-tuk em Colombo, Sri Lanka); q54 (fotografia da posse de João Figueiredo); q60 (dois mapas da expansão da soja no Centro-Oeste).
- Outras versões: O ZIP oficial contém T2OBJ-T01 a T2OBJ-T04 (mesma prova em outras ordens), materiais discursivos e o gabarito definitivo. Apenas a versão T01 foi importada para não duplicar questões.
- O gabarito definitivo traz duas versões; a página 1 corresponde à versão T01 importada.
- As questões 19 e 53 estão anuladas no gabarito definitivo e ficam com status 'anulada' e answer NULL.
- O extrator foi ajustado para separar números de questão que aparecem na mesma block da alternativa anterior (q52/q53).
- As imagens de passagem q35, q36, q38 e q44 foram recuperadas do PDF oficial em 2026-12-07 com recortes fixos (`tools/pdf-ingest/fgv_2026_2_crops.json`). O ZIP foi rebaixado; o SHA-256 do `T2OBJ-T01.pdf` permaneceu idêntico ao manifesto.

### 2026.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2025-12/materiais/dupla-ae_0.zip
- Versão importada: T01; 24 páginas de prova objetiva.
- SHA-256 do PDF: `e1e011fdd9ebe7b8b845d98787d85b15ec8a47c1ed2ea2ca04845604fa01c3be`
- PDF(s) processado(s): `T2OBJ-T01.pdf`
- Gabarito: `Gabarito`
- Situação do gabarito: **preliminar (a banca não publicou versão definitiva; confirmado pelo responsável em 2026-12-07)**.
- SHA-256 do gabarito: `7030bb047afb7c445e8efd0a3935ea47c1d120d477e9ca87da67dface09d3131`.
- Respostas oficiais: `CBADDCBABBECEDAECADBDAAAAEBAAEBADCEDADBEBEACCEABEDBEAEBECDED`
- Imagens anexadas: q16 (tirinha de Bob Thaves (Frank & Ernest)); q47 (foto de Vladimir Putin e Xi Jinping); q48 (obra de Maxwell Alexandre, série Pardo é Papel); q50 (pintura Coroação de uma rainha negra na festa de reis); q52 (desenho da Inscrição da Gavia); q53 (charge de Biganti sobre a sucessão de Médici).
- O ZIP oficial contém T2OBJ-T01 a T2OBJ-T04 (mesma prova em outras ordens) e materiais discursivos. Apenas a versão T01 foi importada.
- O gabarito incluído no ZIP é identificado como preliminar; a banca não publicou versão definitiva na página oficial de provas e gabaritos (confirmado pelo responsável em 2026-12-07).
- Tabelas das questões 2 e 7 reconstruídas em markdown a partir do PDF; fórmulas das questões 13 e 15 transcritas do PDF (a linearização perdia a fração).
- O marcador da questão 16 anuncia 'quatro questões', mas o texto também fundamenta a questão 21; o texto de apoio foi mantido para as cinco questões.

### 2025.2

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2026-08/materiais/2025-2.zip
- Versão importada: Tipo 1; 20 páginas de prova objetiva.
- SHA-256 do PDF: `65f44b826ea4b6d1f348423ea0fa4aa071afc46b76db0215ebc3c6c7b0382aed`
- PDF(s) processado(s): `Tipo 1.pdf`
- Gabarito: `Gabarito-EAESP.pdf`
- Situação do gabarito: **oficial (Gabarito-EAESP.pdf incluído no ZIP)**.
- SHA-256 do gabarito: `3c62a9a8a58f62858b6d742c33741b37f65414b0d86cd2c129383c1191d7bd38`.
- Respostas oficiais: `DACECDCAABBEBBDBEDCEBACAABBAAEBCDABCEAEBDDEACCABADDCAAECCEED`
- Imagens anexadas: q16 (tirinha); q46 (figura/imagem da questão 46); q49 (figura/imagem da questão 49); q51 (figura/imagem da questão 51); q57 (figura/imagem da questão 57).
- Outras versões: O ZIP oficial contém Tipo 1 a Tipo 4 (mesma prova em outras ordens), gabarito e grade de correção. Apenas a versão Tipo 1 foi importada.
- O gabarito tem quatro páginas, uma por versão; a página 1 corresponde à versão Tipo 1 importada.
- Não há questão anulada no gabarito oficial.
- As imagens de apoio dos textos de inglês não foram anexadas; os enunciados e alternativas estão completos em texto.

### 2025.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2025-01/materiais/eaesp_grade_correcao.zip
- Versão importada: A101 - Tipo 1; 18 páginas de prova objetiva.
- SHA-256 do ZIP: `2cccd1c4d6185533ca87dda7ec1675fd2e32422f931c09ad615c9a8525b56c51`
- PDF(s) processado(s): `A101.pdf`
- SHA-256 do(s) PDF(s): `65218d62bb8e445403a6a0164cf67b9dd859a7d88b36bbac1544d07b5ac14ea5`
- Gabarito: `A101-GABARITO.pdf`
- Situação do gabarito: **oficial (alternativas corretas destacadas em amarelo no arquivo A101-GABARITO.pdf do ZIP)**.
- SHA-256 do gabarito: `1ac7ff1f7c5fc4491bd63b3bbe8e76ba2ac9de3e11afb2a5bfcbbe1f9d35933b`.
- Respostas oficiais: `BADEDDECABCACEBECADDCABEBEDBACECEADABDABECBCDADCDBEAEDCEACBB`
- Imagens anexadas: q4 (figura dos quatro quadrados de lados 3, 7, 11 e 13 sobrepostos); q16 (tirinha de Caco Galhardo (Cinco mil anos e quase todas as tiras)); q24 (ilustração de Raul Pompeia que acompanha o trecho de O Ateneu).
- Outras versões: O ZIP oficial também contém as versões `B102`–`D104` (mesma prova em outras ordens). Apenas a versão `A101` foi importada para não duplicar questões.
- A prova A101.pdf é escaneada e não possui camada de texto; a transcrição foi feita com OCR local (Tesseract 5.4, português) e conferência visual das 18 páginas.
- O ZIP oficial contém A101.pdf (Tipo 1) e A101-GABARITO.pdf; apenas A101 foi importado para não duplicar questões entre versões.
- O gabarito foi extraído dos retângulos amarelos vetoriais que destacam a alternativa correta em A101-GABARITO.pdf; as 60 respostas foram conferidas visualmente.
- A questão 4 tem gabarito E (88), conforme o destaque oficial.
- Fórmulas e alternativas com radicais, frações e expoentes foram conferidas nas páginas renderizadas do PDF.

### 2024.2

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2024-10/materiais/eaesp-09-06-2024_gabarito.zip
- Versão importada: A; 22 páginas de prova objetiva.
- SHA-256 do PDF: `9cbac0dd643ffe366af2caccfa0cf9d5bec76c6a9ec66a57f5d536ccabc13142`
- PDF(s) processado(s): `EAESP-Objetivo-A-09-06-2024.pdf`
- Gabarito: `EAESP-Objetivo_Gabarito.pdf`
- Situação do gabarito: **oficial (EAESP-Objetivo_Gabarito.pdf incluído no ZIP)**.
- SHA-256 do gabarito: `08812709a6d6930ecabc46265954f4a8031b417f30cc494316f1c101049eba30`.
- Respostas oficiais: `AADEACBEDDECBCBEECBDDEAABACBDCCBAEEDBABCDAECDCBDEADABCBADCEE`
- Imagens anexadas: q2 (figura geométrica do triângulo e do quadrado); q16 (tirinha de Adão (Heráclito)); q32 (fotografia de um lagarto); q39 (fotografia histórica de três crianças).
- Outras versões: O ZIP oficial contém as versões A a D, gabarito e materiais discursivos. Apenas a versão A foi importada.
- O caderno não numera as questões na camada de texto; os 60 blocos foram reconstruídos pela ordem de leitura e pela posição das alternativas A-E.
- O gabarito tem quatro páginas, uma por versão; a página 1 corresponde à versão A importada.
- Não há questão anulada no gabarito oficial.
- As imagens de apoio dos textos de inglês foram anexadas à primeira questão do bloco.

### 2024.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2025-01/materiais/unificado-objetivo-15-11-23.zip
- Versão importada: A; 26 páginas de prova objetiva.
- SHA-256 do ZIP: `abe83a6e177747d1d0f651946f6a4f0d41dd4dd27c360041f84fb31852c2685b`
- PDF(s) processado(s): `UNIFICADO-A-2024.pdf`
- SHA-256 do(s) PDF(s): `4c98fca23e56087dfecc6584b61aba8c683283cbd9dfe0e0634026c51a98a2c5`
- Gabarito: `UNIFICADO-A-2024-G.pdf`
- Situação do gabarito: **oficial (alternativas corretas destacadas em amarelo no arquivo UNIFICADO-A-2024-G.pdf do ZIP)**.
- SHA-256 do gabarito: `e7d106ce54e2038f1f7b53c235e6d4ff29911ff4c77cdcfc95dd3f3647e20bd3`.
- Respostas oficiais: `DAAEDBCBDBCEECACBECDEDAEBACADBDBCECBAEADDACBEECDABDEBACDACBE`
- Imagens anexadas: q5 (gráfico da taxa de crescimento populacional); q10 (sólido formado por dois cubos idênticos); q12 (cilindro formado por uma folha retangular enrolada); q15 (gráfico da espiral logarítmica); q16 (tirinha de Bob Thaves (Frank & Ernest)); q31 (fotografia de Lyndon Johnson prestando juramento); q46 (logotipo do Drex); q47 (ilustração sobre a disputa tecnológica entre EUA e China); q48 (fotografia do manto tupinambá); q51 (charge de Belmonte (Folha da Noite, 20/7/1934)); q60 (gráfico da matriz energética do Brasil e do mundo).
- Outras versões: O ZIP oficial contém o caderno UNIFICADO-A-2024.pdf e o gabarito UNIFICADO-A-2024-G.pdf. Apenas a versão A foi importada para não duplicar questões.
- O caderno não numera as questões: as 60 questões foram reconstruídas pela ordem de leitura e pela sequência de alternativas A-E.
- O gabarito foi lido dos retângulos amarelos vetoriais do arquivo UNIFICADO-A-2024-G.pdf, na mesma ordem sequencial do caderno.
- A página 3 do PDF traz uma página avulsa 'Questão 51' com a mesma charge da questão 51; ela foi ignorada.
- Expoentes e frações foram linearizados automaticamente (por exemplo, 3^2024 e 16/25). Fórmulas com radicais ou frações compostas podem perder parte da estrutura; a revisão permanece pendente.
- As questões foram importadas com review_status = 'revisar'.

### 2023.2

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2023.2%20EAESP%20AE.zip
- Versão importada: A; 21 páginas de prova objetiva.
- SHA-256 do PDF: `87e12449c95123dab7f70988a8c42bd4796ec04cd13dd60788ea93fd8a631ba3`
- PDF(s) processado(s): `CG-EAESP-Objetivo-A-04-06-23.pdf`
- Gabarito: `CG-EAESP-Objetivo-A-04-06-23-gabarito.pdf`
- Situação do gabarito: **oficial (CG-EAESP-Objetivo-A-04-06-23-gabarito.pdf incluído no ZIP)**.
- SHA-256 do gabarito: `02926e28d9fbf1e5099a85c22dbee861484fb8837f3ec0d67f5323283ec10dfc`.
- Respostas oficiais: `CACAEDBEDADEBCBDEBCBDEDCBAEACAABDDEACBECDBCEABDACEBECADBCAED`
- Imagens anexadas: q11 (figura geométrica); q16 (tirinha); q49 (imagem de apoio do texto de inglês).
- Outras versões: O ZIP oficial contém as versões A a D com gabaritos e materiais discursivos. Apenas a versão A foi importada.
- O caderno não numera as questões na camada de texto; os 60 blocos foram reconstruídos pela ordem de leitura e pela posição das alternativas A-E.
- Não há questão anulada no gabarito oficial.
- As imagens de apoio foram recortadas dos blocos de imagem do PDF.

### 2023.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2023.1%20EAESP%20AE.zip
- Versão importada: unificado; 21 páginas de prova objetiva.
- SHA-256 do ZIP: `007a7bd8363c606c2895a6ad3a7e0214be3b5e7e5556c1637f693cf6da01f8be`
- PDF(s) processado(s): `3-UNIFICADO-2023_1-MAT-HUMANAS_0.pdf + 9-UNIFICADO-2023_1-INGLES-LP.pdf`
- SHA-256 do(s) PDF(s): `MAT 01fbe770bda20367f3bcc2297997e96b71780da1f837d90d74c3cc33eab7ef27; INGLES-LP 5f1e90794dc4fa4afc43f9925a3e8c04ab7f46d72179827f9a97307a3261a296`
- Gabarito: `3-UNIFICADO-2023_1-MAT-HUMANAS-G.pdf; 9-UNIFICADO-2023_1-INGLES-LP-G.pdf`
- Situação do gabarito: **oficial (quadrado preenchido na alternativa correta nos arquivos -G do ZIP)**.
- SHA-256 do gabarito: `MAT-G 4c5264647a1936a1af8ec6687e3c546bd4387692bdfee02616a5fe896b98f947; INGLES-LP-G 72bbfbe4ce9e92f021555f9d963b0c045a7a691dd7702a2798dd8456af2aabdb`.
- Respostas oficiais: `BDADBECECBEDCBDDAEBDCBAACABBDECAAEBDCADECBABDADCACEBDCECCBDE`
- Imagens anexadas: q6 (figura do círculo e do triângulo retângulo); q15 (gráfico do movimento de partículas); q16 (tirinha); q43 (imagem de apoio do texto de inglês); q46 (figura da questão de humanas); q47 (figura da questão de humanas); q48 (tirinha da questão de humanas); q60 (mapa da questão de humanas).
- Outras versões: O ZIP oficial contém os cadernos unificados MAT-HUMANAS e INGLÊS-LP e os respectivos gabaritos -G; não há versões A-D no pacote.
- O mesmo caderno objetivo, com SHA-256 idêntico, também está no ZIP de 2023.1 Direito e Administração Pública; o registro cobre os dois processos seletivos e não foi duplicado.
- O caderno MAT-HUMANAS traz Matemática (1-15) e Ciências Humanas (46-60); o caderno INGLÊS-LP traz Língua Portuguesa (16-30) e Inglês (31-45).
- As questões não são numeradas na camada de texto; os 60 blocos foram reconstruídos pela ordem de leitura e pela sequência de cinco quadrados Wingdings por questão.
- O gabarito foi lido dos quadrados preenchidos (U+F0A3) dos arquivos -G, um por questão.
- A imagem da página 6 do caderno INGLÊS-LP foi anexada à primeira questão do bloco (q43).
- Fórmulas com símbolos Wingdings/CambriaMath podem perder parte da estrutura; a revisão permanece pendente.
- As questões foram importadas com review_status = 'revisar'.

### 2022.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2022.1%20EAESP%20AE.zip
- Versão importada: unificado — Bloco 2 + Bloco 4 (versão -me); 20 páginas de prova objetiva.
- SHA-256 do ZIP: `931ce4e9d1f1c2c2b49b3d403b8dd3936045293136acc1aa3ed041f4d6a0b6b0`
- PDF(s) processado(s): `UNIFICADO-Bloco2-matematica-humanas.pdf + UNIFICADO-Bloco4-ingles-portugues-me.pdf`
- SHA-256 do(s) PDF(s): `BLOCO2 4267c76e8d2a49b19b26396c284c679f55c2958435b1f923b81713a1b38617df; BLOCO4-ME b00529cfc92e2397cff346c90637b2ed3c059db9e0ce55a057b85ad4cc9fe8ab`
- Gabarito: `UNIFICADO-Bloco2-matematica-humanas-GABARITO.pdf; UNIFICADO-Bloco4-ingles-portugues-me-GABARITO.pdf`
- Situação do gabarito: **oficial (quadrado preenchido na alternativa correta nos arquivos GABARITO do ZIP)**.
- SHA-256 do gabarito: `BLOCO2-G 868f4bfbf8264a926f9282cb8ce2bf0cdaa9731f1a516a079c1415eab8a4e6e0; BLOCO4-ME-G ad0d3db5e513554ebe0f4826ce78a8dd93e72a80c865061fe54223290ab4ccd0`.
- Respostas oficiais: `EACEEEDBDDCBDBCCEDCBCEEBDABDAEDECBCABDBAEACDECBCBAEABBDECBCB`
- Imagens anexadas: q9 (figura geométrica); q16 (tirinha de língua portuguesa); q53 (figura da questão de humanas); q56 (figura da questão de humanas); q59 (figura da questão de humanas); q60 (figura da questão de humanas).
- Outras versões: O ZIP também contém a versão `UNIFICADO-Bloco4-ingles-portugues-me_0.pdf` e seu gabarito `...-GABARITO_2.pdf`, com conjunto de questões diferente do Bloco 4 principal. Apenas a versão `-me` foi importada para não duplicar o Bloco 2 compartilhado.
- O Bloco 2 traz Matemática (1-15) e Ciências Humanas (46-60); o Bloco 4 traz Inglês (31-45) e Língua Portuguesa (16-30).
- As questões não são numeradas na camada de texto; os 60 blocos foram reconstruídos pela ordem de leitura e pela sequência de cinco quadrados Wingdings por questão.
- O gabarito foi lido dos quadrados preenchidos (U+F0A3) dos arquivos GABARITO, um por questão.
- O ZIP contém duas versões do Bloco 4; a versão `-me` foi a importada, conforme nota de outras versões.
- As questões foram importadas com review_status = 'revisar'.

### 2022.2

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2022.2%20EAESP%20AE.zip
- Versão importada: unificado — Bloco 2 + Bloco 4; 20 páginas de prova objetiva.
- SHA-256 do ZIP: `e7659108d020d9244a3f4c4fb17ce6203daebc7a03de1919eaa5df8902e3f3d9`
- PDF(s) processado(s): `EAESP-2022_2-Bloco2-matematica-humanas.pdf + EAESP-2022_2-Bloco4-ingles-portugues.pdf`
- SHA-256 do(s) PDF(s): `BLOCO2 ff896080a2d4237bde7d50015837873025f7dc108d0ac93bf37ba1b93a3ff642; BLOCO4 8f54a25aacc4130bd7f4f53ee1c7a5c03ef9a50860aeabf75495c085874f4246`
- Gabarito: `EAESP-2022_2-Bloco2-matematica-humanas_0.pdf; EAESP-2022_2-Bloco4-ingles-portugues_0.pdf`
- Situação do gabarito: **oficial (quadrado preenchido ou retângulo amarelo na alternativa correta nos arquivos _0 do ZIP)**.
- SHA-256 do gabarito: `BLOCO2-G 14c86370dc726543168426bf03d92d06341f2cc379de9a895ca1bd94d830e4ff; BLOCO4-G 2b1a1063a5b7e048ad85b14917bcc46ad7c54908b73d979b474c8e3f45b40420`.
- Respostas oficiais: `CACBCBECDAACECEBEDCDEDCDEBDBDAEECADABADBEBCCDBBBECBCEDACDBDE`
- Imagens anexadas: q3 (figura da questão de matemática); q7 (figura da questão de matemática); q15 (gráfico da questão de matemática); q16 (tirinha de língua portuguesa); q48 (imagem de apoio da questão de humanas); q56 (imagem da questão de humanas); q57 (imagem da questão de humanas); q59 (imagem da questão de humanas); q60 (imagem da questão de humanas).
- Outras versões: O ZIP oficial contém Bloco 1 (redação), Bloco 2 (Matemática/Humanas), Bloco 3 (Matemática Aplicada, com resolução) e Bloco 4 (Inglês/Língua Portuguesa). Apenas os Blocos 2 e 4 são objetivos e foram importados; o Bloco 3 é material de resolução e o Bloco 1 é redação.
- O Bloco 2 traz Matemática (1-15) e Ciências Humanas (46-60); o Bloco 4 traz Língua Portuguesa (16-30) e Inglês (31-45).
- As questões não são numeradas na camada de texto; os 60 blocos foram reconstruídos pela ordem de leitura e pela sequência de cinco alternativas por questão.
- O Bloco 2 usa alternativas mistas: quadrados Wingdings e linhas em Helvetica sem letra; o Bloco 4 usa apenas quadrados Wingdings.
- O gabarito foi lido dos quadrados preenchidos (U+F0A3) e dos retângulos amarelos dos arquivos _0, um por questão.
- As questões foram importadas com review_status = 'revisar'.

### 2021.1

- ZIP/fonte oficial: https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2021.1%20EAESP%20AE.zip
- Versão importada: unificado — Blocos 1 e 3; 20 páginas de prova objetiva.
- SHA-256 do ZIP: `d0ef6e04b00cf81a9b8885b27b3d9aebac7a1ad4bdb78009f6694dfe07c98728`
- PDF(s) processado(s): `UNIFICADO-Objetivo-Bloco1-matematica-humanas.pdf + UNIFICADO-Objetivo-Bloco3-ingles-portugues_0.pdf`
- SHA-256 do(s) PDF(s): `BLOCO1 6bc03f3d97ad6e2ee401351c46a771275f91f1ddfe7d63ad3f219a28cd86fc83; BLOCO3 714538d03b76f6266dcee95c0b38954949cb029f9e7516c729c27f44b8fe587e`
- Gabarito: `G-UNIFICADO-Objetivo-Bloco1-matematica-humanas.pdf; G-UNIFICADO-Objetivo-Bloco3-ingles-portugues.pdf`
- Situação do gabarito: **oficial (quadrado preenchido na alternativa correta nos arquivos G- do ZIP)**.
- SHA-256 do gabarito: `BLOCO1-G 13a7bc556ab0c7570a2f18842a1f88a44d5ccd8267bdb3b2aba936a2277fbdac; BLOCO3-G 3b5911ee2e616d0872766cfe58196168bd19e782b5760ecfb727ac8313fe4fcc`.
- Respostas oficiais: `EEDBCEEBADCCADEEEBADADBDAACCAEDACBCBEDABEAEDCCBACAECDABBEADE`
- Imagens anexadas: q5 (figura geométrica); q16 (tirinha de língua portuguesa); q51 (mapas de massas de ar); q52 (imagem de apoio da questão de humanas); q54 (imagem de apoio da questão de humanas); q59 (imagem da questão de humanas); q60 (foto e quadro da questão de humanas).
- Outras versões: O ZIP oficial contém o Bloco 1 objetivo (Matemática/Humanas), o Bloco 2 de redação, o Bloco 3 objetivo (Inglês/Língua Portuguesa) e o Bloco 4 discursivo de Matemática Aplicada com resolução. Apenas os Blocos 1 e 3 são objetivos e foram importados.
- O Bloco 1 traz Matemática (1-15) e Ciências Humanas (46-60); o Bloco 3 traz Língua Portuguesa (16-30) e Inglês (31-45).
- As questões não são numeradas na camada de texto; os 60 blocos foram reconstruídos pela ordem de leitura e pela sequência de cinco alternativas por questão.
- A maioria das alternativas usa quadrados Wingdings; uma questão de Matemática usa alternativas com letras A-E em MyriadPro-BoldCond.
- O gabarito foi lido dos quadrados preenchidos (U+F0A3) dos arquivos G-, um por questão.
- Fórmulas, frações empilhadas e fatoriais podem perder parte da estrutura; a revisão permanece pendente.
- As questões foram importadas com review_status = 'revisar'.

## Edições não importadas

### 2019.1

- ZIP oficial: `https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2019.1%20EAESP%20AE.zip`
- O pacote contém um RAR com `CGAE-MAT_2.pdf` (Matemática Aplicada, **módulo discursivo**), `CGAE-Redacao_2.pdf` e quatro gabaritos A–D.
- Não há caderno objetivo com os enunciados das 60 questões no pacote oficial. Os gabaritos A–D são apenas folhas de respostas. Sem os enunciados oficiais, a edição **não foi importada**.

### 2024.1 — Período 3

- ZIP oficial: `https://vestibular.fgv.br/sites/default/files/2024-01/materiais/unificado_16112023_g3.zip`
- O pacote contém apenas provas discursivas de Artes e Língua Portuguesa e as respectivas grades de correção.
- Não há prova objetiva de 60 questões; a edição **não foi importada**.

### 2023.1 — Direito e Administração Pública

- ZIP oficial: `https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2023.1%20Direito%20e%20Adm.%20P%C3%BAblica.zip`
- Os cadernos objetivos `3-UNIFICADO-2023_1-MAT-HUMANAS_0.pdf` e `9-UNIFICADO-2023_1-INGLES-LP.pdf`, bem como os gabaritos `-G`, têm SHA-256 idêntico aos da edição 2023.1 EAESP já importada.
- Por isso a edição **não foi duplicada**: o registro 2023.1 (`day = 1`) cobre o mesmo caderno objetivo usado nos dois processos seletivos.

## Extração, imagens e validação

- `tools/pdf-ingest/extract_fgv.py`: extrator das edições modernas com alternativas A–E, leitura em duas colunas, remoção de cabeçalhos/rodapés e associação de textos de apoio (`Texto para as questões de X a Y`).
- `tools/pdf-ingest/extract_fgv_2024.py`: layout antigo de 2024.1, sem numeração de questões; reconstrói os 60 blocos pela ordem de leitura, converte expoentes em `^` e frações em `a/b`, e lê o gabarito dos destaques amarelos.
- `tools/pdf-ingest/extract_fgv_legacy.py`: cadernos de 2024.2 e 2023.2 com alternativas A–E em fonte BoldCond.
- `tools/pdf-ingest/extract_fgv_hybrid.py`: cadernos antigos de 2021.1, 2022.1, 2022.2 e 2023.1. Reconhece quadrados Wingdings vazios/preenchidos, alternativas Helvetica sem letra, alternativas A–E em BoldCond, frações empilhadas e gabaritos com quadrado preenchido ou retângulo amarelo.
- 2025.1 é escaneada e sem camada de texto: a transcrição usou OCR local (Tesseract 5.4, português) com conferência visual das 18 páginas; o gabarito foi lido dos retângulos amarelos vetoriais.
- `tools/pdf-ingest/attach_fgv_images.py`: recorta figuras, tirinhas, fotos, gráficos e mapas em WebP. Para PDFs sem marcadores textuais, usa recortes fixos por página/retângulo (`--crops`). As imagens ficam em `data/assets` (versionadas no repositório) e são servidas em `/assets/*`.
- `tools/pdf-ingest/fgv_*_crops.json`: recortes manuais das edições antigas, quando o PDF não permite localizar a figura por marcador.
- `tools/pdf-ingest/fgv_editions.json`: manifesto com fontes, hashes, respostas, imagens e observações de cada edição.
- `tools/pdf-ingest/validate_fgv.py`: confere, por edição, 60 questões, cinco alternativas, gabarito, áreas 15/30/15, idiomas 15/15, imagens, documento fonte e estado de publicação.
- `tools/pdf-ingest/report_fgv.py`: gera o consolidado `reports/fgv_cobertura.md`; os relatórios por edição são gerados localmente e não versionados.
- `tools/pdf-ingest/publish_fgv.py`: liga `institutions.publish = 1` de forma auditável, mantendo `license_status = 'incerto'` e `review_status = 'revisar'`.

## Riscos conhecidos

- Em 2021.1 a 2023.2, fórmulas, frações empilhadas e fatoriais podem perder parte da estrutura; a revisão permanece pendente.
- Em 2024.1, expoentes e frações foram linearizados automaticamente; fórmulas compostas podem perder estrutura.
- O gabarito de 2026.1 é preliminar; a banca não publicou versão definitiva na página oficial (confirmado pelo responsável em 2026-12-07).
- A licença é incerta; não há termo oficial de reuso localizado.
- Não há revisão manual aprovada; `review_status = 'revisar'` em todas as questões, por decisão explícita do responsável ao autorizar a publicação.

## Decisão de escopo

- V1 local concluída com 12 edições, 720 questões, 717 gabaritos e 3 anuladas.
- Apenas uma versão de cada caderno foi importada; versões alternativas da mesma prova foram descartadas para evitar duplicatas.
- 2023.1 Direito/Adm. Pública usa o mesmo caderno objetivo de 2023.1 EAESP e não foi duplicada.
- 2019.1 e 2024.1 Período 3 não têm prova objetiva completa no pacote oficial e ficaram fora do escopo.
- Publicação na API autorizada explicitamente pelo responsável em 2026-12-06: `publish = 1`, `license_status` mantido como **incerto**, `review_status = 'revisar'` mantido por decisão do responsável.
