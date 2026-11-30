# Roteiro de teste na sala do Owlbear

Marque cada item. Quando algo falhar, anote o **número do passo**, o que apareceu e (se puder) um print.
Os testes com o Owlbear simulado já passaram; este roteiro cobre o que só a sala real mostra. **Recarregue a sala antes de começar** (o código mudou: cartão central, alcance, área).

## 0. Preparação

1. No PowerShell, na pasta do projeto: `npm run dev` (precisa ficar rodando). A porta tem de ser **5173**.
2. No Owlbear, no perfil, **remova** a extensão "Owlbear PF2e" e **adicione de novo** com `http://localhost:5173/manifest.json`.
   (O manifest ganhou a página de fundo; sem reinstalar, as barras sobre os tokens e a ferramenta de área não carregam.)
3. Abra uma sala **como mestre** (conta dona da sala). Importe a ficha da Linari (ID `487618`) na aba **Ficha**.
4. Para o teste de jogador (passos 9 e 10): abra a mesma sala numa **janela anônima** com outra conta, como jogador, e instale a extensão lá também.

**Esperado:** a aba Ficha mostra a Linari; no topo há as abas Ficha, Combate, **Criaturas** (só o mestre vê) e Dados.

## 1. Token da Linari

1. Selecione o token da Linari no mapa → aba Ficha → **Vincular ao token selecionado**.
2. Aplique **Dano 5**.

**Esperado:** o token mostra o nome, `CA 21 · PV 43/48` e a barra de PV (com 5 de dano). A ferramenta **Área PF2e** aparece na barra de ferramentas do mapa.

## 2. Criaturas: um modelo, vários tokens

1. Aba **Criaturas** → cadastre um modelo: Nome `Goblin`, CA `15`, PV `20`, Fort `5`, Ref `7`, Vont `3`, Percep `4`.
2. No mapa, selecione **3 tokens** (Shift ou arrastando). Clique em **Vincular aos tokens selecionados**.

**Esperado:**
- A lista **Em jogo (3)** mostra Goblin 1, Goblin 2, Goblin 3, cada um com PV 20/20.
- Cada token mostra o próprio nome e a linha `CA 15 · PV 20/20` (para o mestre).
- **Dano 8** no Goblin 1 não muda os outros dois.

## 3. Ataque simples com cartão

1. Por padrão a pergunta **já vem ligada para todos**: nada rola sem você confirmar. (Não há nada para ligar.)
2. Clique em **Ataque** da Bastard Sword. A faixa pede o alvo. Clique no token do Goblin 1.
3. Aparece "deseja rolar os dados?" com o alvo, o bônus e o dano. Clique em **Rolar dados**.

**Esperado:** um **cartão** com `d20 N +10 = total contra a CA do alvo → grau`, o dano (dobra no crítico), e na linha de baixo
`Penalidade: neste ataque: nenhuma · no próximo ataque: −5`. O cartão **não mostra a CA nem os PV** do Goblin. O token do Goblin 1 atualiza a barra.

4. Ataque de novo no mesmo goblin.

**Esperado:** o ataque sai com `−5` e o cartão diz `no próximo ataque: −10`.
5. Teste também **Cancelar** na pergunta: nada deve ser rolado, e o alvo continua escolhível.
6. **Rolagem automática: removida.** Todo ataque, teste e salvaguarda sempre pergunta antes de rolar (com o contador de bônus).

## 4. Magia de um alvo (acerto automático e ataque)

1. Conjure **Force Barrage** (rank 1) e clique num goblin.
2. Conjure **Needle Darts** (truque) e clique num goblin.

**Esperado:** Force Barrage gasta uma bolinha do rank 1 e aplica dano sem teste. Needle Darts rola ataque contra a CA. Em ambos, o cartão aparece.

## 5. Magia de área com salvaguarda

1. Conjure **Vomit Swarm** (rank 2). A faixa muda para "cone de 30 pés. Posicione no mapa".
2. Mova o mouse sobre o mapa.

**Esperado:** o contorno do cone acompanha o mouse, partindo do token da Linari.

3. Aponte para os 3 goblins e **clique**.

**Esperado:** os goblins dentro do cone ficam marcados ("3 alvo(s) marcado(s) (Goblin 1, ...)"). Clique num token para marcar/desmarcar. Se errar, **Posicionar área** reposiciona.

4. Clique em **Resolver (N)**.

**Esperado — o cartão:**
- uma linha de **dano rolado uma vez** (2d8);
- um bloco por goblin, com `Reflexos: d20 N +7 = total contra CD 20`, o grau, o multiplicador (×0, ×½, ×1, ×2) e o dano final;
- **sem PV dos goblins**;
- os PV reais de cada goblin (aba Criaturas) mudaram de forma diferente.

5. Confira que a bolinha do rank 2 foi gasta só ao resolver (e não ao cancelar com Esc).

## 6. Magia com efeitos (condições)

1. Conjure **Dizzying Colors** (rank 1, cone de 15 pés) e resolva em 2 ou 3 goblins.

**Esperado:** o cartão mostra o grau de cada um, o texto do efeito e as **Condições** (Atordoado 1, Cego, Ofuscado conforme o grau). Na aba Criaturas, as condições aparecem em fichinhas com **×** para remover.

## 7. Cura e ficha de jogador como alvo

1. Aplique Dano 20 no token do Zar (ou outra ficha vinculada). Conjure **Soothe** nele.

**Esperado:** o cartão mostra a cura e os PV restantes. Num alvo de ficha de jogador, o cartão **mostra** os PV (são públicos).

## 8. Emanação

1. Conjure **Necrotic Bomb** (magia de foco): emanação de 10 pés ao redor do token da Linari. Sem clique: a área aparece e marca os vizinhos.

## 9. Como jogador (janela anônima)

1. Importe uma ficha, vincule ao token dele e ataque um goblin.

**Esperado:** o cartão do jogador **não mostra CA nem PV** do Goblin. O token do goblin mostra só o **estado** (Ileso, Ferido, Muito ferido, Crítico, Caído) e uma barra aproximada, sem números.

2. Peça para o mestre fechar a aba e repita o ataque.

**Esperado:** depois de uns 6 segundos, "O mestre não respondeu".

## 10. Iniciativa e turnos

1. Aba **Combate** → role a iniciativa da Linari; no mestre, na aba Criaturas, **Iniciativa** de cada goblin.
2. **Iniciar combate** e **Próximo turno**.
3. Aplique **Amedrontado 2** na Linari e passe o turno dela.

**Esperado:** a ordem aparece para todos, o turno atual fica destacado, e o Amedrontado cai para 1 no fim do turno dela.

## O que mandar de volta se algo falhar

- O número do passo e o que você esperava versus o que aconteceu.
- A frase da faixa de status (a linha abaixo da faixa roxa), se houver erro em vermelho.
- Um print do mapa para problemas de posição (barras, texto ou área).
- Se o problema for no mestre ou no jogador.

Os pontos mais prováveis de precisar de ajuste: o desenho e o encaixe do cone, a posição do texto sob os tokens e o tamanho do cartão dentro do popover.

---

## Novidades para conferir (rodada mais recente)

### 11. Cartão no meio da tela, para qualquer rolagem
1. Clique numa **perícia** (por exemplo Ocultismo), numa **salvaguarda** e num **atributo** na aba Ficha.
2. Role um dado na aba **Dados** (d20 com bônus e CD).
3. Role a **iniciativa** na aba Combate.

**Esperado:** em cada um abre um cartão **no centro da tela** (não dentro do painel), com a rolagem (`d20 [14] +9 = 23`) e, havendo CD, `contra CD 20 → Sucesso`. Rolar de novo **troca** o cartão. O **×**, o Esc e um clique fora o fecham. Ataques e magias abrem o mesmo cartão com mais linhas.

### 12. Emanação: reposicionar
1. Conjure **Necrotic Bomb** (foco). A emanação aparece ao redor do seu token, sem clique.
2. Clique em **Posicionar área** e depois num ponto do mapa.

**Esperado:** o contorno acompanha o mouse (encaixado no centro das casas) e, ao clicar, a área muda de lugar e os tokens dentro dela são remarcados (agora o conjurador também conta, se estiver dentro). O cone, que já funcionou, deve continuar certo.

### 13. Alcance da explosão (área vermelha)
1. Conjure uma magia de **explosão** com alcance (qualquer uma com área tipo burst).
2. Passe o mouse mais longe que o alcance.

**Esperado:** o contorno fica **vermelho**; clicar mostra "Fora do alcance da magia (N pés)" e **não posiciona**. Voltando para dentro do alcance, o contorno volta a roxo e o clique funciona.

### 14. Alcance de magia de um alvo
1. Com a Linari vinculada a um token, conjure **Fear** (30 pés) e clique num goblin a **mais de 6 casas** de distância.
2. Depois num goblin mais perto.
3. Ligue **Vários alvos**, marque um perto e um longe.

**Esperado:** o longe é recusado com `Fora do alcance: Goblin 2 está a 45 pés e Fear alcança 30 pés.` e **nada é gasto**; o perto funciona e abre o cartão. No modo de vários alvos só o de perto fica marcado.

Medida: casas vizinhas (inclusive na diagonal) = 5 pés; 6 casas em linha = 30 pés.

### 15. Backup das criaturas (aba Criaturas)
1. Com alguns goblins cadastrados e em jogo, clique em **Exportar arquivo**. Deve baixar `criaturas-pf2e-AAAA-MM-DD.json`. Se o download não começar (o Owlbear pode bloquear), use **Copiar backup**: o texto vai para a área de transferência (ou aparece na caixa "Ver ou colar o texto do backup").
2. A frase "Último backup" deve mostrar a data e hora.
3. Aplique dano num goblin e apague um modelo. Depois clique em **Importar arquivo (mesclar)** e escolha o arquivo: o modelo apagado volta, e os goblins em jogo voltam ao PV do arquivo.
4. **Importar arquivo (substituir tudo)** pede confirmação e troca tudo pelo conteúdo do arquivo. (Uma cópia das criaturas anteriores fica guardada como segurança.)
5. Tente importar um arquivo qualquer (outro .json ou um texto): deve recusar com uma mensagem clara, sem alterar nada.
6. Os tokens que já estavam vinculados voltam a funcionar depois de importar (mesmo mapa).
7. Com criaturas cadastradas e nenhum backup (ou mais de 7 dias), aparece o aviso vermelho para exportar.

### 16. Durações das condições e Próximo round
1. Com a Linari e dois goblins na iniciativa, **inicie o combate**. No turno da Linari, conjure **Fear** num goblin até dar **falha crítica** (ou aplique à mão uma condição para ver o rótulo).
2. O cartão mostra `Amedrontado 3, Fugindo (1 rodada)`. Na aba Criaturas a fichinha vira `Fugindo · 1 rd`, e a tag sobre o token também.
3. **Próximo turno** até voltar ao turno da Linari: **Fugindo acaba** e a sala recebe "Goblin 1: Fugindo terminou." (o Amedrontado 3 fica; ele cai 1 no fim do turno do goblin).
4. Conjure **Dizzying Colors** (falha: Cego por 1 rodada): mesma contagem.
5. **Próximo round** (botão novo, ao lado de Próximo turno, só com o combate ativo): passa por todos os turnos que faltam, contando as condições de cada um, e abre o round seguinte. A sala recebe "Rodada N começou: turno de X. O MAP de todos foi zerado.".
6. Em cada jogador: depois do Próximo round, o ataque volta a ser o **nº 1** (sem −5). Também volta ao nº 1 quando chega o turno da própria personagem.
7. Remover uma condição pelo ×/− tira também o tempo dela.

Limites: durações longas (1 hora, até o descanso) só aparecem como rótulo; Atordoado, Lento e Morrendo ainda não perdem ações sozinhos.

### 17. Ajustes rápidos de interface (toque e organização)
1. **Seções recolhíveis na Ficha:** toque no título de cada bloco (Pontos de vida, Condições, Atributos, Perícias, Ataques, Magias…) para abrir ou fechar. Atributos, Perícias e Token começam **fechados**; o resto, aberto. Recarregue a sala: a escolha de cada bloco deve ficar lembrada.
2. **PV com um toque:** no bloco Pontos de vida, os botões **−5 −1 +1 +5** tiram ou curam na hora (o PV temporário absorve o dano primeiro), sem digitar.
3. **Barra de ação embaixo:** a pergunta "deseja rolar os dados?" e a escolha de alvo agora ficam **abaixo do painel**, fora da rolagem, e **só uma aparece por vez** (enquanto a pergunta está aberta, a faixa de alvo se esconde e volta depois). O aviso vermelho de alcance fica dentro dela.
4. **Toque:** num celular ou tablet (tela de toque), botões, caixas e seleções têm pelo menos 44 px, com 8 px de folga. No computador ficam um pouco maiores que antes (36 px).

### 18. Abas por tarefa e cabeçalho fixo
**Reinstale a extensão** (o manifest mudou: o painel ficou mais alto, 600 px).
1. Abas novas: **Ação** (ataques, magias, foco), **Testes** (atributos, salvaguardas, perícias e dados avulsos), **Ficha** (PV, condições, token, importar, descansar), **Combate** e **Mestre** (só o mestre; criaturas, backup e backup). Antes havia Ficha, Combate, Criaturas e Dados.
2. **Cabeçalho fixo** em todas as abas: nome, classe, PV com barra, CA e até 4 condições. Tocar nele abre a aba Ficha.
3. Sem ficha importada, o painel abre na aba Ficha. Com ficha, abre em **Ação**. Selecionar um token vinculado também leva para Ação.
4. O campo **Alvo (CD/CA)** aparece em Ação e em Testes e é o mesmo valor nos dois.
5. A linha de status (erros e resumos) agora fica **na barra de baixo**, visível em qualquer aba.
6. **Celular ou tablet:** a barra de abas vai para **baixo** da tela. No computador ela fica em cima.

### 19. Cartão de magia, "Mostrar a todos" e Barreira de Músculos
1. Na aba **Ação**, **toque numa magia** (por exemplo Fear ou Bless). Abre **no meio da tela** o cartão "o que esta magia faz": rank, tradições, traços, ações (◆ ◆◆ ◆◆◆, reação), alcance, área, alvos, duração, descrição (em inglês, como no Foundry) e uma linha dizendo **o que a extensão automatiza** (ou "Sem automação").
2. **Conjurar** só acontece ao clicar no botão **Conjurar** do cartão: o cartão fecha e o fluxo de sempre começa (alvo, pergunta, cartão de resultado).
3. O botão discreto **Mostrar a todos** (rodapé, canto direito, em todos os cartões, inclusive ataques e magias): o mesmo cartão aparece no meio da tela de **todos os outros** na sala, com "Mostrado por NOME" e sem o botão Conjurar. Teste com uma janela de jogador.
4. **Barreira de Músculos** (Muscle Barrier, magia de foco da Linari): Conjurar → escolha o alvo (**pode ser você mesma ou um aliado**, até 30 pés). Concede **20 PV temporários** (10 base + 10 por rank acima do 1º; magia de foco no nível 4 = rank 2). Os PV temporários **não acumulam** (vale o maior). O cartão mostra "PV temporários +20". O +1 de Atletismo e a perda do servo (thrall) ficam com você.

### 20. Bestiário do mestre (aba Mestre)
1. **Busca** por nome, traço, pasta ou nota; **ordenar** por nome ou nível; filtros de **pasta** e de **traço**; ★ **Favoritas**.
2. Cada criatura é uma linha com ★, nome, nível, CA e PV, e o botão **Vincular**; toque na linha para **abrir a ficha**: traços, salvaguardas, Percepção, deslocamento, imunidades/resistências/fraquezas, ataques, notas e origem. Botões: Vincular aos tokens selecionados, Editar, **Duplicar**, Remover.
3. As criaturas ficam em **pastas** (grupos) que abrem e fecham. "Sem grupo" fica por último.
4. **+ Nova criatura:** nome, nível, CA, PV, salvaguardas, Percepção, deslocamento, **pasta** (com sugestões das já usadas) e **traços** (separados por vírgula).
5. **Importar do Foundry:** digite o nome **em inglês** (Goblin Warrior, Skeleton Guard…). Traz nível, CA, PV, salvaguardas, Percepção, traços, deslocamento, ataques e defesas, e põe na pasta do livro (por exemplo "Monster Core"). Nome que não existe mostra um aviso claro.
6. Editar uma criatura importada **mantém** os ataques e a origem. O **backup** (Exportar/Importar) leva todos os campos novos.

### 21. Tocar no token de uma criatura (mestre)
1. Com criaturas vinculadas a tokens, **toque num token de criatura** no mapa (como mestre). O painel vai sozinho para a aba **Mestre**, rola até o cartão dessa criatura em **Em jogo**, destaca com um contorno roxo por uns segundos e **abre a ficha completa** dela (traços, números, defesas, ataques, notas).
2. Tocar no token de um **jogador** continua abrindo a ficha dele na aba Ação.
3. Em **Em jogo**, cada criatura também tem "Ficha completa" para abrir e fechar à mão. A escolha fica lembrada enquanto o painel está aberto.

### 22. Histórico na barra da direita (todos)
1. À direita da tela há um botão redondo com um **pergaminho**. Toque nele: abre a barra **Histórico** com as rolagens e avisos da mesa (mais recentes no topo). Toque de novo (ou no **×**, ou Esc) para fechar. Vale para mestre e jogadores.
2. O painel principal não tem mais a lista de rolagens, e os balões de rolagens e avisos foram removidos (só o histórico mostra). Erros ainda aparecem como aviso.
3. Com a barra **fechada**, cada rolagem nova acende uma bolinha vermelha com a contagem no pergaminho; ao abrir, zera.
4. Os **nomes** dos jogadores aparecem claros e legíveis, mesmo com cores escuras.
5. **Limpar** apaga o histórico só no seu navegador. O histórico guarda as últimas 100 entradas.
6. Se o botão cobrir algo do Owlbear no seu monitor, me diga a posição que prefere (hoje: 82 px da borda direita, 110 px do topo).

### 23. Tema "grimório"
Confira nos dois painéis e nos cartões: fundo escuro com detalhes dourados, títulos em Cinzel, CA em escudo, abas com ícones (barra de baixo no celular) e contornos legíveis. Reporte o que ficar apertado ou ilegível.

### 24. Cada jogador só abre a própria ficha
1. O jogador coloca o **próprio token** no mapa, importa a ficha dele (Ficha) e usa **Vincular ao token selecionado**. Num token que ele não colocou, aparece o aviso "só pode vincular a um token seu".
2. Depois de vinculado, ao reabrir a extensão a ficha **já vem fixa** ("Ficha fixada ao seu token") e o campo de importar some.
3. Tocar no token de **outro jogador** não abre a ficha dele. O **mestre** (dono da sala) abre qualquer ficha tocando no token.
4. Tokens vinculados antes desta versão valem para quem os criou.

### 25. Engrenagem de visibilidade das criaturas (mestre)
1. Em **Em jogo**, cada criatura tem uma engrenagem **⚙**. Ela abre "Visível aos jogadores" com seis opções separadas: **o token no mapa**, **o nome**, **a barra e o estado de PV (sem números)**, **os PV em números**, **as condições nas fichinhas** e **a CA (escudinho no token)**.
2. **Padrão** de uma criatura recém-vinculada: token **escondido** dos jogadores, nome "Criatura", sem condições, sem números. A **barra de PV** aparece (só com o estado: Ileso, Ferido…).
3. Marque cada opção e confira, numa janela de jogador, que só aquilo muda: o token surge/some, o nome real aparece, os PV viram "PV 12/20", as condições voltam como fichinhas.
4. O mestre sempre vê tudo (CA, PV, condições). A CA só aparece para os jogadores se a opção da CA estiver ligada (padrão: escondida).
5. Criaturas vinculadas antes desta versão passam a usar o padrão acima (nome "Criatura" até você ligar a opção).

### 26. PV dentro da barra, CA no escudinho e bônus de CA
1. No token vinculado, os **PV em números** ficam **dentro da barra** (ex.: "12/48 +5" com PV temporários). Sob o token fica só o nome.
2. A **CA** aparece num **escudinho ao lado esquerdo** do token (as fichinhas de condição continuam à direita). Nas criaturas, só o mestre vê o escudo; os jogadores nunca veem a CA.
3. **Erguer o escudo:** quem tem escudo na ficha (Pathbuilder) vê, na aba Ação, o botão "Erguer o escudo (CA +N)". Ao usar, a CA sobe N (no cabeçalho, na ficha e no escudinho), aparece a fichinha "Escudo erguido" e o bônus **cai no início do seu próximo turno** (na aba Combate). Clicar de novo abaixa o escudo.
4. **Truque Escudo (Shield):** ao lançar (Linari tem preparado), a CA sobe **+1** até o início do seu próximo turno. Bônus de circunstância **não acumulam**: com o escudo erguido (+2) e a magia (+1) vale o maior (+2).
5. Condições continuam mexendo na CA: Desprevenido/Caído −2 (circunstância, soma com o bônus do escudo), Amedrontado/Fatigado (status).
6. Um ataque contra o personagem usa a CA **já com** o escudo.

### 27. Alcance das áreas (emanação e explosão)
Na grade, uma **emanação de 10 pés** cobre **2 casas** em volta do conjurador (um quadrado); a 3ª casa fica de fora. Teste com a Necrotic Bomb: um token **colado** (5 pés) e um a **2 casas** (10 pés) são atingidos; a **3ª casa** (15 pés) e a diagonal da 3ª casa **não**. O conjurador não é atingido. Uma **explosão de 20 pés** cobre 4 casas a partir do centro; a 5ª fica de fora.

### 28. Bônus extra e ajustes manuais
1. O campo **Alvo (CD/CA)** saiu da aba Ação: ataques escolhem o alvo pelo **token** no mapa. Na aba **Testes** ele virou **CD do teste** (opcional), para testes de perícia contra uma CD.
2. O campo **Bônus extra (próxima rolagem)** foi removido (redundante). O bônus de uma rolagem agora é só o **"Bônus nesta rolagem"** (− / +) da caixa "deseja rolar?", que aparece antes de qualquer teste ou ataque. Confira que ele existe e soma só nessa rolagem. Em testes, o cartão mostra "(bônus +2)".
3. Na aba **Ficha**, o bloco **Ajustes manuais** corrige dados: **Ajuste de CA** (ex.: +1 num lugar que dá bônus de defesa) e **Ajuste de PV máximo**. Mudam a CA no cabeçalho, na ficha, no escudinho do token e a CA usada contra ataques. Apagar o número desfaz o ajuste.

### 29. Área visível a todos, escudo no canto e toque no token (mestre)
1. **Área de magia para todos:** ao posicionar a área (cone, explosão, emanação), ela aparece **também para os outros jogadores** na hora em que é posicionada (a prévia seguindo o mouse é só de quem conjura). Depois de resolver, ela some para os outros em cerca de 6 segundos. Se estiver fora do alcance (vermelha), não é mostrada.
2. **Escudo da CA** agora fica no **canto inferior direito** do token, encostado na ponta da barra de PV.
3. **Mestre toca num token de criatura:** vai para a aba Mestre, **abre a seção "Em jogo"** se estiver recolhida, rola até o cartão da criatura, destaca e abre a ficha completa.

### 30. Criaturas sem dados
1. (A rolagem automática foi removida; o flanqueio fica sempre no cartão de confirmação.)
2. Na aba **Mestre**, em **Em jogo**, aparece um aviso vermelho quando há tokens ligados a criaturas que **não existem neste navegador** (causa do erro "sem dados cadastrados"). O botão **Desvincular esses tokens** limpa o vínculo para vincular de novo a partir do bestiário.

### 31. Dano personalizado por arma e contador de bônus antes de rolar
1. Em **Ação > Ataques**, cada arma tem uma engrenagem **⚙**. Ela abre o editor de **modos de dano**: o primeiro é o da ficha; use **+ Novo modo** para criar outros (por exemplo "Duas mãos" 1d12+3, ou "Com Ikon" 1d12+5), com nome e fórmula (`1d12+5 slashing`). Marque o círculo do modo em uso.
2. O botão **Dano** mostra a fórmula do modo em uso e rola esse dano. O **ataque aplica o dano do modo escolhido sozinho** ao acertar, inclusive o dobro no crítico. Fórmula inválida mostra um aviso e não é salva.
3. **Perícias, atributos, salvaguardas e Percepção** agora **perguntam antes de rolar** e têm um **contador de bônus** (− e +, ou digite) para somar ou subtrair só naquela rolagem. O mesmo contador está na confirmação de ataque. O cartão mostra "(bônus +2)".

### 32. Ícone da ferramenta de área
O ícone roxo "Área PF2e" **não fica mais na barra de ferramentas**. Ele aparece só enquanto você posiciona uma área de magia (cone, explosão, linha) e some quando a área é posicionada, cancelada (Esc) ou resolvida. O posicionamento funciona igual: clique no mapa, fora do alcance fica vermelho, Esc cancela.

### 33. Pesquisar criaturas do Foundry (mestre)
1. Aba **Mestre > Importar do Foundry**: ao abrir, a extensão baixa **uma vez** a lista de criaturas dos pacotes (Monster Core, Bestiários 1 a 3, NPC Core, etc.) e guarda por 7 dias. Na primeira vez pode levar alguns segundos.
2. **Digite** parte do nome em inglês (ex.: `goblin`, `wolf`, `skeleton guard`): aparece a lista de resultados com o pacote de cada um. **Toque no resultado** para importar (nível, CA, PV, salvaguardas, ataques…). Pode usar várias palavras em qualquer ordem.
3. O botão "Buscar e adicionar" (nome exato) continua funcionando.
4. Se o GitHub limitar os pedidos, aparece um aviso para tentar de novo em alguns minutos.

### 34. Ataques automáticos das criaturas (mestre)
1. Em **Mestre > Em jogo**, cada criatura com ataques tem o bloco **Atacar (automático)**, com um botão por ataque (ex.: "Fangs +19 (2d12+10 piercing)"), o contador **Ataque nº** (com **Novo turno**), um campo de **Bônus** e a caixa **Alvo flanqueado**.
2. Toque no ataque e **selecione no mapa o token do alvo** (um jogador ou outra criatura), como os jogadores fazem. O sistema rola contra a CA (com condições, flanqueio e penalidade de ataques múltiplos: −5/−10, ou −4/−8 em ataque ágil), **aplica o dano** (PV temporários primeiro) e mostra o cartão **para todos**. A CA e os PV de criaturas continuam secretos nos cartões.
3. O contador de ataques volta a 1 com **Novo turno**, ou sozinho quando a rodada muda (Próximo turno / Próximo round na aba Combate).
4. Dano com mais de um dado ("2d6+4 slashing + 1d6 fire") automatiza só o primeiro; dano não lido aparece como "dano manual".
5. **Rolar iniciativa de todas** (em Em jogo) rola Percepção + d20 de todas as criaturas e as coloca na iniciativa de uma vez. Nos dois casos, o nome na iniciativa respeita a engrenagem (escondido = "Criatura").

### 35. Cabeçalho da aba Mestre e condições à mão
1. Na aba **Mestre**, o cabeçalho da ficha do mestre (nome, PV, CA) **some**, ganhando espaço. Ao tocar num token de criatura, o cabeçalho passa a mostrar **só a criatura em foco** (nome, PV, CA e condições). Ao sair da aba, volta o cabeçalho da ficha.
2. Em cada criatura de **Em jogo**, a linha **[condição] [valor] [rodadas] [Valor −1 por rodada] + Condição** aplica uma condição à mão. Com **rodadas**, ela acaba sozinha depois desse tempo (contado no início do turno de quem sofre). Com **Valor −1 por rodada**, o valor cai 1 no fim do turno dele até acabar (aparece "−1/rd"). **Amedrontado** já cai 1 por turno sozinho.
3. **Atordoado** segue a regra do PF2e: no início do turno de quem sofre, o valor cai pela quantidade de ações perdidas (até 3) e acaba.
4. Entraram condições que faltavam: Petrificado, Acelerado, Controlado, Sobrecarregado, Não detectado, Despercebido e Dano persistente. A contagem funciona para quem está na iniciativa (criaturas entram com **Iniciativa** ou **Rolar iniciativa de todas**).

### 36. Bestiário em janela grande
1. Na aba **Mestre**, o botão **Abrir bestiário (tela grande)** abre uma janela grande **no meio da tela** com a busca, os filtros, **Importar do Foundry** (com pesquisa por nome), **+ Nova criatura** e a lista de modelos. A aba Mestre fica só com **Em jogo**, iniciativa e backup.
2. **Selecione os tokens no mapa antes** de abrir (a janela cobre parte do mapa) e toque em **Vincular** na criatura escolhida. As criaturas novas aparecem em **Em jogo** na hora, sem fechar a janela. Feche com **×** ou **Esc**.
3. Na importação do Foundry, digite parte do nome em inglês (ex.: `wolf`, `dragon`) e toque no resultado.

### 37. O que a condição muda some junto com ela
Ao acabar a condição (tempo contado na aba Combate, ou removida à mão), a **CA** e o **PV máximo** voltam ao normal na ficha, no cabeçalho, no escudinho do token e para os ataques contra o personagem. Teste: lance Escudo (CA 21 → 22), passe o turno/rodada até a fichinha sumir e confira que a CA voltou a 21 em todo lugar. Vale também para Desprevenido, Caído, Fatigado, Drenado e Escudo erguido. Fichas salvas antes desta versão passam a se corrigir sozinhas quando o personagem faz qualquer ação ou é importado de novo.

### 38. Habilidades das criaturas (mestre)
1. Criaturas importadas do Foundry trazem suas **habilidades com salvaguarda** já cadastradas (ex.: Breath Weapon: Reflexos CD 30 básica, 12d6 ácido, linha de 80 pés; Frightful Presence: Vontade CD 28, emanação de 90 pés, Amedrontado). Em **Em jogo**, o bloco **Habilidades (automáticas)** lista cada uma com um botão **Usar**.
2. **Selecione no mapa os alvos** (Shift para vários) e toque em **Usar**: o sistema rola a salvaguarda de cada alvo contra a CD, rola o dano **uma vez** para todos, aplica ×0/×½/×1/×2 (básica) e as **condições** na falha. O cartão aparece para todos; a CA e os PV de criaturas continuam secretos.
3. **+ Nova habilidade** cadastra à mão: nome, salvaguarda, CD, básica ou não, dano (`12d6 acid`), área (cone, linha, explosão, emanação), condição na falha com valor e duração. O **×** remove.
4. **Habilidades com área** (cone, linha, explosão, emanação): **Usar** abre a **área no mapa**, como nas magias dos jogadores (cone e linha saem do token da criatura; a emanação já sai dela; Esc cancela). Os tokens de dentro entram numa **lista de alvos** sob a habilidade; você **ajusta**: selecionar um token novo o adiciona, selecionar um da lista o tira (ou toque no × do alvo). **Resolver (N)** rola tudo; **Cancelar** descarta. **Alvos à mão** pula a área e deixa você montar a lista selecionando os tokens (Shift para vários). A área fica visível para **todos** enquanto você posiciona e por alguns segundos depois de resolver.

### 39. Rolagem automática removida e botão Histórico
1. Não existe mais a opção de rolagem automática (nem para o mestre, nem para o jogador): tudo pergunta antes de rolar.
2. O botão **Histórico** abre e fecha a barra da direita e **não esconde mais o painel** (antes ele deixava a janela vazia).
3. O dano de um ataque vai primeiro para os **PV temporários**; por isso um ataque pode "não tirar PV" se o alvo tinha PV temporários (o cartão e o histórico mostram "PV de X: a/b").

### 40. Lixeira para remover criaturas
1. No **bestiário (janela grande)**, cada modelo tem um ícone de **lixeira** ao lado de Vincular: remove o modelo do bestiário (pede confirmação). Serve para apagar duplicatas. As criaturas já em jogo continuam.
2. Em **Mestre > Em jogo**, cada criatura tem uma lixeira no cabeçalho: **desvincula do token e remove** a criatura (pede confirmação).

### 41. Habilidades pelo mesmo sistema dos jogadores
**Usar** numa habilidade abre a **mesma faixa de alvos** das magias dos jogadores (Posicionar área, Vários alvos, Resolver, Limpar, Cancelar): a área no mapa (visível a todos), a seleção de tokens, a confirmação "Rolar dados" com o contador de bônus e o cartão com o resultado (que aparece para todos). Substitui a lista de alvos própria que a habilidade tinha antes.

### 42. Imunidades, fraquezas e resistências
O dano das criaturas do mestre passa a ser ajustado **por tipo** (ataques, magias de salvaguarda e acerto automático): primeiro os multiplicadores (crítico ×2, salvaguarda básica), depois **imunidade** (zera), **fraqueza** (soma) e **resistência** (subtrai, mínimo 0; só a maior por tipo). "Físico" cobre cortante/perfurante/contundente; "exceto" é respeitado quando é um tipo de dano. Imunidade a acertos críticos devolve o dano crítico ao normal. O cartão mostra a linha **Defesas** (ex.: "resistência fire 5: −5"); para criaturas secretas aparece só "o dano foi ajustado pelas defesas do alvo". Fichas de jogador ainda não têm defesas.

### 43. Tradução nos cartões de magia
No cartão "o que esta magia faz", o botão **Traduzir para PT-BR** traduz a descrição (serviço gratuito MyMemory, com glossário de termos de regra e cache no navegador); **Ver original (inglês)** volta. Se você clicar em **Mostrar a todos** com a tradução na tela, o cartão chega **já traduzido** para os outros (que também podem ver o original). Tradução automática: confira termos de regra. Se o limite diário do serviço acabar, o cartão avisa.

### 44. Talentos e características na ficha
Na aba **Ficha**, a seção **Habilidades** lista os talentos importados do Pathbuilder (classe, ancestralidade, perícia, geral, herança, concedidos) e as **características de classe e ancestralidade**. Tocar num item abre o cartão com a descrição do Foundry (ações, traços, pré-requisitos), o botão **Traduzir para PT-BR** e **Mostrar a todos** (que envia traduzido se estiver traduzido). O que o Foundry não tem (ex.: Thralls, Nephilim) mostra um link para o Archives of Nethys. Fichas importadas antes desta versão precisam ser **reimportadas** para ganhar as características de classe.

### 45. Criar criaturas com o mesmo esquema da importação
No bestiário, **+ Nova criatura** (e **Editar**) agora tem os mesmos campos de uma criatura importada do Foundry: além dos números, **Imunidades, Resistências e Fraquezas** (textos separados por vírgula, ex.: `fire 5`), a lista de **Ataques** (nome, bônus, dano, traços) e as **Habilidades** automáticas (CD, salvaguarda, dano, área, condição). Ataques e habilidades ficam num rascunho e só valem ao **Cadastrar**/**Salvar alterações**. Editar uma criatura importada também permite mudar essas listas.

### 46. Painel do mestre mais limpo
Em **Mestre**, cada criatura em jogo é uma **linha só** (nome, CA, PV, estado, ⚙ e lixeira); toque para abrir. Aberta, mostra salvaguardas, condições ativas e a linha **Dano/Cura/Temp./Iniciativa/Ver no mapa**; **Ataques**, **Habilidades**, **Aplicar condição** e **Ficha completa** são grupos que abrem só quando você precisa. Tocar no token de uma criatura abre o cartão dela. O **Backup** ficou recolhido e os textos de ajuda foram removidos.

### 47. Iniciativa só das criaturas marcadas
Em **Mestre > Em jogo**, cada criatura tem uma **caixinha** à esquerda. Marque as que entram na iniciativa: ao marcar, aparece um campo para **digitar a iniciativa** (vazio = rola d20 + Percepção, com as condições). **Iniciativa das marcadas (N)** coloca todas de uma vez; **Marcar todas/Desmarcar todas** ajuda. O botão **Iniciativa** de dentro do cartão também usa o valor digitado. Substitui o antigo "Rolar iniciativa de todas".

### 48. Alvos à mão em magias e habilidades de área
Na faixa de alvos de uma magia (ou habilidade de criatura) **com área**, o botão **Alvos à mão** descarta a área desenhada e começa uma lista vazia: clique nos tokens para marcar/desmarcar e use **Resolver**. **Posicionar área** volta a usar a área.

### 49. Ataques das criaturas com a tela "deseja rolar os dados?"
Ao escolher o alvo de um ataque de criatura (Mestre > Ataques), aparece a **mesma tela de confirmação** dos jogadores: alvo, bônus do ataque, **Ataque nº N: MAP … · o próximo terá …**, dano, o contador **Bônus nesta rolagem**, **Inimigo flanqueado** e **MAP normal / Sem MAP / Conta como 2 ataques**. **Cancelar** mantém o ataque esperando outro alvo. Os campos antigos "Bônus" e "Alvo flanqueado" do bloco de ataques foram removidos (agora ficam nessa tela).

### 50. Ataques de criaturas iguais aos dos jogadores
Em Mestre > cada criatura > **Ataques**, cada ataque tem a mesma linha da ficha do jogador: nome + botão **Ataque +X** (já com o MAP da criatura) + botão **Dano XdY** (rola só o dano). **Ataque** mostra a **mesma faixa de alvo** dos jogadores ("…: selecione o token do alvo no mapa" com **Cancelar**; Esc também cancela), depois a tela "deseja rolar os dados?". Magias de área e habilidades de criatura já usavam a mesma faixa, com **Alvos à mão**.

### 51. Barra de PV e escudo da CA reposicionados
Sobre o token, a **barra de PV** agora é uma **pílula** (cantos arredondados) um pouco mais estreita que o token, com os números dentro, encostada na borda de baixo; o **nome** fica logo abaixo dela. O **escudo da CA** (mesma cor e formato) fica no **canto inferior direito**, sobre a borda do token, logo acima da ponta da barra. Cores da barra (verde/amarelo/vermelho) e dos PV temporários não mudaram.

### 52. Manobras (aba no Ação)
Em **Ação**, duas abas: **Ataques e magias** e **Manobras**. Em Manobras: **Agarrar** (Atletismo vs Fortitude → Agarrado/Contido), **Derrubar** (Atletismo vs Reflexos → Caído; falha crítica: você cai), **Empurrar** (Atletismo vs Fortitude), **Desarmar** (Atletismo vs Reflexos), **Amedrontar** (Intimidação vs Vontade → Amedrontado 1/2) e **Fintar** (Enganação vs Percepção → Desprevenido). Toque na manobra, depois no token do alvo (jogador ou criatura): aparece a tela "deseja rolar os dados?" (bônus nesta rolagem; MAP normal/sem MAP/conta como 2 nas manobras de ataque), o sistema rola a perícia contra a **CD do alvo** (10 + salvaguarda/Percepção; criaturas do mestre não revelam a CD) e aplica as condições do grau de sucesso, com duração (Agarrar/Fintar: até o fim do seu próximo turno). Efeitos em você (cair ao falhar criticamente) vão para a sua ficha. A tela de confirmação é a mesma de todas as rolagens (inclui "Inimigo flanqueado", que não muda a CD de manobras). Cartão com teste, efeito e condições.

### 53. Aba Morrendo (só fichas de jogador)
Quando um jogador chega a **0 PV** (por ataque, magia ou pelo botão Dano), a aba **Morrendo** aparece sozinha e abre: ele fica **Inconsciente** e **Morrendo 1** (+ o valor de **Ferido**). Na aba: contadores **Morrendo / Ferido / Condenado** com − e + (correções); **Teste de recuperação (CD 10 + Morrendo)**, no início do turno, com a caixa de confirmação (sucesso crítico −2, sucesso −1, falha +1, falha crítica +2; ao chegar a 0 estabiliza e ganha Ferido); **Levou dano com 0 PV** (+1) e **Dano crítico** (+2); **Estabilizar** (Primeiros Socorros/Medicina, sem Ferido); **Recuperação heroica** (sem Ferido; os Pontos de Herói não são contados pela ficha); **Curar** (acima de 0 PV: perde Morrendo e Inconsciente e ganha Ferido 1 ou +1; a aba some). Morre ao chegar a **Morrendo 4**, ou menos com **Condenado** (4 − Condenado); há **Desfazer a morte**. Dano em quem está estabilizado volta a deixá-lo Morrendo. Criaturas do mestre não usam isso.

### 54. Visibilidade em massa (criaturas marcadas)
Em **Mestre > Em jogo**, as caixinhas de marcar (as mesmas da iniciativa) também servem para a visibilidade: com criaturas marcadas aparece **Visível aos jogadores: N marcada(s)** com as mesmas opções da engrenagem (token, nome, barra, PV em números, CA, condições). Ligar ou desligar uma opção vale para todas as marcadas (o token some/aparece no mapa na hora). Se as marcadas estão diferentes, a opção aparece **indeterminada** (traço); ao clicar, vira ligada para todas.

### 55. Botão do histórico no canto inferior direito
O botão do **histórico** (pergaminho, com a bolinha de mensagens novas) fica no **canto inferior direito**, logo à esquerda da escala (5ft) do Owlbear; o painel do histórico abre **para cima**, acima dele. A aba "Histórico" saiu da barra de abas do painel (só o botão abre e fecha o histórico).

### 56. Aba Morrendo fica até o descanso (Ferido e Condenado)
A aba **Morrendo** agora também aparece (sem abrir sozinha) **enquanto a pessoa estiver Ferida ou Condenada**, mesmo com PV: mostra os contadores, **Descansar** (Condenado −1; Ferido acaba se os PV estão cheios) e **Ferido acaba** (PV cheios + 10 minutos, ou Tratar Ferimentos). O **Descansar** da Ficha (casters) faz o mesmo. Quando não sobra Ferido nem Condenado, a aba some. Abre sozinha só ao cair a 0 PV.

### 57. Dano de magia ajustável (ações e fórmula)
1. Conjure **Force Barrage** (custo "1 a 3 ações"): na caixa "deseja rolar?" aparece **Dano (pode editar)** com um seletor de ações.
2. Troque para 3 ações: a fórmula vira três projéteis (`1d4+1 force; 1d4+1 force; 1d4+1 force`). Role e confira o cartão.
3. Edite a fórmula à mão (ex.: `2d8 fire`), role, e conjure a mesma magia de novo: a fórmula guardada volta sozinha, com o aviso "guardada neste navegador". O botão **Padrão** apaga o ajuste.
4. Teste com uma magia de ataque (ex.: Needle Darts) e com uma de salvaguarda básica. Fórmula inválida (ex.: `abc`) não rola e destaca o campo.

### 58. Correções de magia vindas do repositório
1. Importe uma ficha que tenha **Force Barrage**. Em `localStorage` (`pf2e.spell-fixes.data`) aparece a correção; magias que não estão no índice não geram pedido de rede.
2. Conjure a magia com 1, 2 e 3 ações: a fórmula vem do arquivo `public/spell-fixes/force-barrage.json` (rank 1).
3. Desligue a rede e conjure de novo: continua funcionando com o que ficou guardado.
4. Edite a fórmula e clique em **Sugerir correção**: o texto pronto (nome, `ações@rank`, fórmula) é copiado para colar no arquivo do repositório.
5. Para adicionar uma magia: crie `public/spell-fixes/<nome-da-magia>.json`, inclua o nome no `index.json`, aumente a `version` e rode `npm run check:fixes`.

### 59. Celular: o painel fecha enquanto você toca no token
1. No celular, no **Bestiário** (janela grande), toque em **Vincular**: o bestiário e o painel fecham; toque no token e o bestiário volta.
1b. Na Ficha, toque em **Vincular ao token selecionado**: o painel fecha. Toque no token no mapa: ele é vinculado e o painel volta com a mensagem. (Também vale para **Desvincular**, e para **Vincular** nas criaturas do mestre.)
2. Toque em **Ataque** (ou numa manobra, ou numa magia de um alvo): o painel fecha, você toca no alvo e o painel volta já com "deseja rolar?". O mesmo vale para o ataque de uma criatura do mestre.
3. Magia de área (explosão, cone, linha): o painel fecha, você toca no mapa para posicionar e o painel volta com Resolver. Emanação normal não fecha. "Vários alvos" e "Alvos à mão" fecham o painel para você tocar nos tokens; reabra o painel para Resolver.
4. Abrir o painel à mão antes de tocar no token cancela a espera. No computador nada muda (usa o token selecionado).

### 60. Mover o botão do histórico
1. **Segure** o botão do histórico por cerca de meio segundo (no computador, também vale o botão direito do mouse). Uma camada escura cobre a tela e mostra o botão para arrastar.
2. Arraste o botão para onde preferir e toque em **Pronto**. O botão volta para a posição escolhida, e o painel do histórico abre acima dele.
3. A posição fica guardada neste navegador, até para a próxima vez que abrir a sala. **Posição padrão** na mesma tela devolve o botão ao canto inferior direito.
4. Um toque curto continua abrindo e fechando o histórico, como antes.

### 61. Menu de 3 pontinhos do token: Horda e Condições (só o mestre)
1. Selecione um token e abra o menu de 3 pontinhos: aparecem **PF2e: Horda** (com um token só) e **PF2e: Condições** (com um ou vários).
2. **Horda** num token sem criatura: escolha o modelo do bestiário e a quantidade total (ex.: 4). O token vira o nº 1 e surgem 3 clones nas casas livres ao redor, com fichas "Goblin 2, 3, 4", PV próprios. Aparecem em "Em jogo".
3. **Horda** num token que já é "Goblin 1": ele fica, e os clones continuam a numeração (se já existe Goblin 3, os novos são 4, 5…).
4. Os clones seguem a visibilidade do token original (um token escondido gera clones escondidos).
5. **Condições**: selecione 2 ou 3 tokens (criaturas e/ou personagens), abra o menu e ponha Amedrontado 2: vale para todos, a CA do personagem se ajusta, e as fichinhas aparecem no token se a criatura mostra condições. **−** até 0 tira a condição; condições sem valor têm **Aplicar/Tirar**. O "~" indica que os tokens têm valores diferentes.

### 62. Iniciativa: tocar na criatura leva a tela até o token
1. Na aba **Combate**, toque no **nome** de quem está na ordem de iniciativa (criatura ou personagem).
2. A tela anda até o token dele (mantendo o zoom), o token fica selecionado e, **no celular**, o painel fecha para o mapa ficar à vista. No computador o painel continua aberto.
3. A aba não muda sozinha (a seleção feita pelo toque não abre a ficha). Quem não tem token no mapa mostra "não tem token vinculado".

### 63. Habilidades da criatura como cartões
1. Importe uma criatura do Foundry (ex.: Goblin Warrior) e abra a ficha do modelo ou de uma instância: há o grupo **Habilidades (texto)** com um botão por habilidade (passivas, reações, ações).
2. Toque numa: abre o cartão com a descrição em inglês, traços, custo de ações, o botão de **traduzir** e o de **mostrar a todos**.
3. As instâncias (Goblin 1, 2…) mostram o mesmo texto do modelo.
4. Criatura importada **antes** desta versão: o grupo diz que o texto não foi guardado; **Buscar do Foundry** traz as habilidades sem mexer em PV, condições nem vínculo com o token.
5. Criatura cadastrada à mão: mostra "Nenhuma habilidade com texto" e não tem o botão do Foundry.

### 64. Magias das criaturas (Conjurar)
1. Importe uma criatura conjuradora do Foundry (ex.: Adult Blue Dragon, Lich) e crie a instância num token. Se ela já estava importada: em **Habilidades (texto)** use **Buscar do Foundry** no modelo.
2. A instância ganha o grupo **Magias**, com cada lista (CD e ataque) e um botão **Conjurar** por magia. Magias inatas por dia mostram os usos (ex.: 2/2).
3. **Conjurar** uma magia de salvaguarda/área (ex.: Fireball): escolha os alvos ou a área no mapa, confirme a caixa "deseja rolar?" (dano ajustável), e cada alvo rola a salvaguarda contra a CD da lista; o dano e as condições são aplicados.
4. Magia de ataque (ex.: Ray of Frost): usa o ataque de magia da lista contra a CA do alvo.
5. Cancelar na caixa de confirmação **não** gasta o uso. Confirmar gasta; com 0 usos o botão fica desativado; **Restaurar usos** devolve todos.
6. Os jogadores não veem a lista de magias da criatura.

### 65. Aba Mestre mais enxuta
1. A faixa de status acima das abas fica em **uma linha** (com reticências) e não cobre mais a ficha. **Tocar nela** abre o texto inteiro (com rolagem); uma nova mensagem fecha de novo.
2. Resultados repetidos (vários alvos "sem dados") aparecem uma vez só, com texto curto.
3. O aviso vermelho dos tokens sem criatura vira um selo pequeno **"N token(s) sem criatura"**; tocar nele mostra a explicação e o botão **Desvincular esses tokens**.
4. **Tocar num token** de criatura: a tela vai para a aba Mestre, a linha da criatura rola até o meio e fica **destacada por alguns segundos**, e a ficha **não abre** (se já estava aberta, continua).

### 66. Aba Mestre no estilo da ficha (celular)
1. Cada criatura em jogo é um cartão no mesmo estilo do cabeçalho da ficha do jogador: contorno com cantos dourados, nome em Cinzel dourado, barra de PV e **CA em escudo**; condições aparecem como etiquetas coloridas (até 3, depois "+N").
2. Tocar no token destaca o cartão com brilho dourado (fechado).
3. Aberto, o cartão mostra **Habilidades** como botões (um por habilidade, roxos, como na ficha do jogador): toque para ler a descrição, traduzir e mostrar a todos. O agrupamento antigo virou **Usar com salvaguarda**.
4. Criatura sem o texto guardado (importada antes): aparece o grupo **Habilidades (texto)** com **Buscar do Foundry**.

### 67. Cenas na aba Mestre
1. **+ Cena** cria uma cena. Cada cena é um cartão (mesmo estilo): caixinha, nome, prévia dos nomes das criaturas, quantidade no escudo, **+** e ⚙. Tocar abre e mostra as criaturas dentro.
2. A caixinha da cena marca todas as criaturas dela. As marcadas valem **entre cenas**: marque duas salas e use **Iniciativa das marcadas** para juntá-las. **Marcar todas** marca tudo.
3. Com criaturas marcadas aparece **Mover N marcada(s) para…**. Na ⚙ de cada criatura há o campo **Cena**.
4. **+** (ao lado do escudo) abre o bestiário com o aviso "Vinculando na cena: X"; o que for vinculado entra na cena (salvas ou importadas do Foundry). **Abrir bestiário** (topo) e o botão **Sem cena** do aviso limpam o destino.
5. **Horda** (3 pontinhos do token): os clones entram na cena do token original (ou na cena escolhida no +).
6. ⚙ da cena: renomear ou excluir (as criaturas vão para "Sem cena"). Sem nenhuma cena criada, a lista continua simples.

### 68. Duas abas do mestre no mesmo navegador
1. Abra a mesma sala em duas abas do mesmo navegador, ambas como mestre.
2. Faça um ataque contra uma criatura: o histórico mostra **uma só** rolagem (antes aparecia repetida, com dados diferentes) e o dano é aplicado **uma vez**.
3. Uma rolagem simples (ex.: Percepção) também aparece uma vez no histórico, e o contador de não lidas sobe de 1 em 1.

### 69. Área sem piscar, erros agrupados e aviso do conjurador
1. **Celular:** conjure uma magia de área (cone, linha ou explosão), toque em **Posicionar área** e arraste o dedo pelo mapa. O contorno acompanha o dedo **sem piscar** (antes sumia e voltava a cada movimento). Ao soltar, a área final fica fixa e os alvos são marcados.
2. Resolva uma magia de área com vários alvos **sem criatura cadastrada** (ex.: 6 tokens soltos): o cartão mostra **um só bloco** "Alvo (6 alvos) — sem dados", e não seis iguais.
3. Conjure uma magia de um alvo e clique no **próprio token**: o aviso diz "Esse é o token do próprio conjurador". Num token sem ficha nem criatura: "Esse token não tem ficha nem criatura vinculada".

### 70. Barra de PV, escudo e fichinhas acompanham o token ao arrastar (REVERTIDO)
**Revertido:** anexar os desenhos ao token (`attachedTo`) fez as barras sumirem e travou a página da extensão numa sala com vários tokens vinculados (painel preto). Voltou ao desenho solto. Para tentar de novo: testar numa sala real com 5 ou mais tokens vinculados, abrindo o painel depois, antes de publicar.

1. No computador e no celular, **arraste** um token vinculado (criatura ou ficha) devagar pelo mapa, sem soltar.
2. **Esperado:** a barra de PV, o escudo da CA, o nome e as fichinhas de condição **andam junto com o token o tempo todo**, e não ficam parados até soltar.
3. Gire o token (se a sala permitir): os textos **não giram** junto. Apague o token: tudo some com ele. Esconda o token: os desenhos também somem.
4. Se a barra voltar a ficar para trás, anote em que aparelho foi (a sala pode ter recusado o anexo e usado o modo antigo).

### 71. Engrenagem rola sozinha até o conteúdo
1. **Aba Ação:** na ⚙ do dano de uma arma (principalmente as de baixo), o painel rola até a arma e o editor de dano aparece, sem rolar à mão.
2. **Aba Mestre:** na ⚙ de uma criatura em jogo, o painel rola até o cartão da criatura, e as opções de Cena e "Visível aos jogadores" ficam à vista. Na ⚙ de uma cena (renomear/excluir) acontece o mesmo.
3. **Esperado:** o bloco para logo abaixo do cabeçalho fixo (nada fica escondido por ele). Ao **fechar** a engrenagem o painel não rola.
4. Vale no computador e no celular.

### 74. Magias: bolinhas de espaço junto das magias de cada rank
Na aba Ação, em "Magias — …", cada rank mostra o título e as **bolinhas de espaço na mesma linha** ("RANK 1 ●●"), com as magias daquele rank logo abaixo. Tocar numa bolinha marca ou desmarca um espaço usado. Truques não têm bolinhas. Um rank com espaços mas sem magia preparada (ex.: rank 3 vazio) aparece só com a linha de bolinhas, depois dos outros. Conjurar uma magia de rank 1 gasta uma bolinha da linha "RANK 1".

### 73. Celular: aba Combate e altura do painel
1. Aba **Combate** no celular (360 px): "Rolar iniciativa de …", "Adicionar" e o resto cabem na tela, quebrando linha quando precisa; nenhum botão passa da borda.
2. O painel no celular **não pode ficar mais alto que a tela**: o tamanho de partida no manifesto é 700 (um valor maior empurrava a barra de alvos e as abas para fora da tela, e não dava para posicionar a área da magia). Só no computador a altura cresce, por código.
3. Conjure uma magia de área no celular e **posicione a área**: a barra com Posicionar área, Alvos à mão e Resolver aparece inteira.

### 72. Altura do painel (código removido)
O Owlbear limita o painel lateral a cerca de 70% da janela, então o pedido de altura maior por código foi removido: a altura é a do manifesto (700) e a largura continua 460. Conferir só que o painel abre normal, com as abas, no computador e no celular.

### 75. Histórico: balão ou aba no painel (cada jogador escolhe)
1. Por padrão nada muda: o botão de pergaminho continua no canto do mapa e abre o balão do histórico.
2. No painel, toque no **⋮** (no computador, canto superior direito, no fim da barra de abas; no celular, no fim da barra de baixo). Abre o menu **Histórico da mesa** com **Balão flutuante no mapa** (marcado) e **Aba no painel**.
3. Escolha **Aba no painel**: o botão e o balão somem do mapa na hora, aparece a aba **Histórico** e ela abre com a lista (mesmas rolagens e avisos, com **Limpar**).
4. Com a aba em outra tela, peça uma rolagem a alguém: aparece a bolinha vermelha com o número de novidades na aba Histórico. Abrir a aba zera a bolinha.
5. Volte pelo **⋮** para **Balão flutuante no mapa**: a aba some, o painel volta para Ação e o botão do histórico reaparece no mapa.
6. A escolha fica guardada no navegador de cada jogador (o mestre e cada jogador escolhem a sua). Recarregar a página mantém a escolha.

### 76. Ler o que uma condição faz
1. Na aba **Ficha**, em **Condições**, adicione uma condição (ex.: Amedrontado). O nome na fichinha fica com um sublinhado pontilhado.
2. Toque no **nome** (não no − / + / ×): abre o cartão padrão no meio da tela, com o nome em português e o original ("Amedrontado (Frightened)"), a marca **Condição** e o texto oficial do Foundry em inglês.
3. **Traduzir para PT-BR** e **Mostrar a todos** funcionam como nos talentos e itens.
4. "Escudo erguido" abre a ação **Raise a Shield** e "Magia Escudo" abre a magia **Shield**.
5. Mestre: nas criaturas, o nome de cada condição da fichinha também abre o cartão.
6. Os botões − / + / × continuam só mudando a condição, sem abrir o cartão.
