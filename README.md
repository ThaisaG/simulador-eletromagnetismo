# Simulador de Eletromagnetismo

Simulador web aberto para o ensino de Eletromagnetismo no Ensino Médio em escolas
públicas de Mossoró/RN – Projeto de pós-doutorado **FAPERN / PROFIS-UFERSA**.

O simulador funciona no navegador do celular ou do computador, **não precisa de
instalação** e, depois de aberto uma vez, **continua funcionando sem internet**.

## Módulos

| Módulo | Situação |
| --- | --- |
| Campo Elétrico | em breve |
| **Campo Magnético** | disponível |
| Indução Eletromagnética | em breve |

### Campo Magnético

- **Três menus**, na barra de baixo (cabem na tela do celular):
  - **Adicionar**: ímã em barra, ferradura, disco, fio, espira, solenoide,
    bússola e gaussímetro;
  - **Visualizar**: grade de bússolas, linhas de campo, régua e campo da Terra
    (com a intensidade);
  - **Medir**: gráfico, medir ao longo de uma linha, incluir o campo da Terra nas
    medidas, exportar e importar CSV.

  O botão **Reiniciar** (⟲ no celular) volta tudo ao começo.
- **Vários ímãs**: use o menu **Adicionar** para colocar ímãs na tela (até 6).
  Há três tipos: **barra**, **ferradura** e **disco**.
- **Controles de cada ímã**: toque (ou clique) num ímã para selecioná-lo. Aparece um
  painel compacto, logo acima (ou abaixo, ou ao lado) do objeto, sem cobri-lo: uma
  barra de ícones — **girar** (↺ e ↻), **cortar**, **📌 fixar**, **🧲 juntar**,
  **🔍 ver por dentro** e **🗑 remover** — e a **força** do ímã. O nome de cada
  ícone aparece ao passar o mouse, ao focar pelo teclado ou com um toque longo no
  celular (e é lido pelos leitores de tela). O painel pode ser arrastado pela
  barra de título e some ao tocar numa área vazia ou ao apertar **Esc**. No
  celular, vira uma faixa fina na parte de baixo da tela, que pode ser recolhida
  (▾). Fios, espiras, solenoides, bússolas e gaussímetros têm painéis iguais.
  Para mover, arraste o ímã; para girar, arraste também a bolinha redonda que
  aparece na frente do ímã selecionado.
- **Quebrar o ímã**: com um ímã selecionado (barra, ferradura ou disco), o
  painel mostra os botões de corte, cada um com um pequeno desenho do ímã e uma
  linha tracejada que indica onde será o corte; ao passar o mouse (ou focar o
  botão pelo teclado), a mesma linha tracejada aparece sobre o ímã na tela. As
  explicações (caixa amarela) fecham sozinhas depois de alguns segundos ou ao
  tocar fora delas.
  - **Cortar atravessando os polos**: o corte é perpendicular à magnetização.
    Cada pedaço ganha um polo novo na face do corte (um N e um S frente a
    frente), e os pedaços se atraem.
  - **Cortar ao longo dos polos**: o corte é paralelo à magnetização. Os dois
    pedaços ficam lado a lado, cada um com N e S nas mesmas pontas do original;
    com polos iguais lado a lado, eles se repelem e se afastam um pouco.
  - **Barra**: atravessando, vira duas barras de metade do comprimento;
    ao longo, duas barras finas lado a lado. Dá para cortar de novo, até pedaços
    de 1 cm de comprimento ou 0,5 cm de largura.
  - **Ferradura**: atravessando, divide a ferradura na curva em duas peças em
    forma de L, cada uma com um N e um S (o polo novo aparece na face do corte).
    **Cortar só a perna do N** (ou **do S**) separa um pedaço reto, com N e S.
    Ao longo, vira duas ferraduras finas, uma dentro da outra.
  - **Disco**: segue a magnetização do desenho (S à esquerda, N à direita, ao
    longo de um diâmetro). Atravessando, vira duas metades com um N e um S
    frente a frente na face reta; ao longo, duas metades lado a lado, cada uma
    com S à esquerda e N à direita.

  Depois de cada corte aparece a mensagem "Não existe polo magnético isolado:
  cada pedaço continua sendo um ímã completo, com polo norte e polo sul.",
  seguida da explicação do corte feito. Cada pedaço tem força proporcional ao
  seu tamanho e o campo total continua sendo a soma de todos (até 12 ímãs e
  pedaços na tela).
  - **🔍 Ver por dentro**: mostra o interior dos ímãs como uma grade de
    pequenas setas, os **domínios magnéticos**, todas apontando do S para o N
    (na ferradura, seguindo a curva). Ao quebrar, as setas de cada pedaço
    continuam alinhadas, e por isso cada pedaço ainda é um ímã. Um texto
    explica os domínios.
  - **🧲 Juntar**: aproxima os pedaços do mesmo ímã até se encaixarem de novo, no
    lugar original, formando outra vez o ímã inteiro (o pedaço selecionado fica
    parado). Se algum pedaço foi removido, os que sobraram se encaixam; pedaços
    de barra cortados só atravessando os polos viram uma barra menor.
- **Interação entre ímãs** (mesa lisa vista de cima): cada ímã (ou pedaço) sente
  a força e o torque de todas as outras fontes — ímãs, pedaços, espiras,
  solenoides e fios. Os ímãs se atraem ou se repelem, giram, deslizam com atrito
  até parar e, ao encostar, grudam ou param sem atravessar um ao outro. Polos
  opostos se atraem e polos iguais se repelem (aparece uma mensagem curta).
  Pedaços cortados atravessando os polos voltam a se atrair; cortados ao longo
  dos polos se afastam. A Terra não gira os ímãs (só as bússolas).
  Cada ímã é um polígono com a sua orientação (a barra e os pedaços de barra são
  retângulos; o disco, um polígono de muitos lados; a ferradura, uma fileira de
  quadriláteros ao longo da curva): ao encostar, ficam face com face, sem se
  sobrepor; se houver sobreposição (por exemplo, um ímã largado em cima de outro),
  eles são separados aos poucos. O giro tem um freio que acompanha a força do
  campo: o ímã gira até se alinhar e para, quase sem balançar, e, quando a
  velocidade fica muito pequena, ele assenta e fica parado. Com ímãs próximos, a
  simulação usa passos de tempo menores. A força entre dois ímãs é sempre igual e
  oposta nos dois (um ímã nunca sofre força nem torque do próprio campo).
  Proteções: os pedaços de um ímã quebrado já nascem separados por uma folga; a
  força entre discos e ferraduras muito próximos tem um limite (distância mínima
  de 4 mm entre os dipolos internos); a velocidade e o giro dos ímãs têm um máximo; nenhum ímã
  sai da área visível; e, se alguma posição, ângulo, momento, força ou campo
  virar NaN ou infinito, o passo é descartado, o ímã volta à última posição
  válida e um aviso aparece no console.
  - **Interação entre ímãs: ligada / desligada** (começa ligada).
  - **📌 Fixar** (no painel do ímã): prende o ímã na mesa com um alfinete. O ímã
    que está sendo arrastado fica preso na mão e fica livre ao ser solto.
  - **⏸ Pausar** e **🐢 Câmera lenta** (5 vezes mais devagar).
  - **Forças**: mostra ou esconde as setas roxas da força em cada ímã (com o valor
    em newtons) e um pequeno arco indicando o torque.
  - **ⓘ Como as forças são calculadas?**: painel com duas abas, **Básico**
    (para alunos do Ensino Médio) e **Avançado** (o mesmo modelo de ímã do campo:
    polos espalhados pelas faces da barra com F = q·B, dipolos de 1 cm na ferradura com
    U = −m·B e suavização ε, F = −∇U numérico, τ = m × B + r × F, 3ª lei de
    Newton).
    Mostra também, ao vivo, para o ímã selecionado: o momento magnético, a
    força resultante, o torque e uma tabela com a força de cada outro ímã (e de
    cada corrente) sobre ele, que somadas dão a seta roxa.
  - **❓ Pergunta para pensar**: "Se você soltar um ímã perto de outro, com o polo
    norte virado para o polo norte do outro, o que acontece primeiro: ele se
    afasta ou ele gira?", com a resposta.

  Como é calculado: com o mesmo modelo de ímã das linhas, bússolas e gaussímetro.
  Quem está perto de uma barra sente o campo exato dela: nos dipolos, F = ∇(m·B)
  (numérica) e τ = m × B; nos polos das faces de outra barra (4 pontos de Gauss
  por face), F = q·B. Entre discos e ferraduras (divididos em dipolos de cerca de
  1 cm), a energia de cada par é U = −m·B, com o campo de cada dipolo suavizado
  bem de perto para a força não explodir no contato. Cada par é calculado uma vez
  só, então as forças obedecem à 3ª lei de Newton (F_AB = −F_BA) e os torques
  conservam o momento angular. Cada ímã tem massa
  proporcional ao tamanho, atrito com a mesa e amortecimento; os contatos são
  resolvidos por impulsos, com atrito entre os ímãs.
- **Materiais no campo magnético**: em **Adicionar → Materiais** (ou em
  **Aplicações → 🧪 Materiais no campo magnético**) abre uma **bancada de
  laboratório** vista de lado: um ímã à esquerda e, logo ao lado do polo Norte,
  uma esfera do material pendurada por um fio num suporte (haste e braço).
  - **Fonte do campo** (painel "Fonte"):
    - **Ímã de neodímio** (padrão): um bloco de 3 × 2 × 2 cm com Br = 1,2 T,
      calculado como prisma (polos espalhados pelas faces, integrados
      exatamente), com cerca de 510 mT junto à face N (o valor aparece no
      apoio do ímã). Arraste o ímã (ou use o controle "Distância" ou as setas
      do teclado) para aproximá-lo ou afastá-lo do fio (1,2 a 12 cm); a vista
      se abre se ele for longe.
    - **Eletroímã**: corrente ajustável (0 a 10 A, começa em 2 A) e botão
      **Ligar/Desligar**.
  - **Resultado em destaque**: o fio se inclina suavemente para o ímã, para
    longe dele ou quase nada. Uma linha tracejada vertical marca a posição do
    fio sem campo, com o ângulo do desvio escrito ao lado, e um selo grande
    mostra **ATRAÍDA** (azul), **REPELIDA** (laranja) ou **QUASE NADA**
    (cinza; desvio de equilíbrio abaixo de 1°). A seta da força fica ao lado
    da amostra (nunca em cima do ímã), com o valor em newtons.
  - **Materiais** (um só menu): ferro, níquel, cobalto, gadolínio, magnetita,
    ímã de neodímio, alumínio, cobre, água, bismuto, grafite pirolítico e
    supercondutor; no mesmo menu, as montagens **Comparar 4 materiais**,
    **Grafite pirolítico levitando** e **Supercondutor levitando**.
  - **Ferro doce / Aço** e o **teste do clipe**: com o ferro, um clipe de papel
    fica num pedestal ao lado da amostra. Perto do ímã, os dois ferros o
    puxam. Afastando o ímã (ou desligando o eletroímã), o aço continua
    magnetizado e segura o clipe; o ferro doce não.
  - **Temperatura** (com **🔥 Maçarico** e **❄ Nitrogênio líquido**): ao mudar
    a temperatura, aparece um termômetro ao lado da amostra, e o metal fica
    incandescente quando muito quente. Cada ferromagnético tem a sua
    temperatura de Curie Tc:
    - ferro: 770 °C;
    - níquel: 358 °C;
    - cobalto: 1115 °C;
    - gadolínio: 20 °C (ele começa resfriado, a 0 °C);
    - magnetita: 585 °C;
    - ímã de neodímio: cerca de 310 °C.

    Acima de Tc, o material vira paramagnético, com a susceptibilidade da lei de
    Curie–Weiss, χ = C/(T − Tc). Por exemplo, o ferro a 1000 °C tem χ ≈ 0,01. A
    atração cai centenas a milhares de vezes, sem ampliação, e aparece o aviso
    "Passou da temperatura de Curie: o ferro deixou de ser atraído com força".
    O ímã de neodímio aquecido acima de Tc perde a magnetização para sempre.
  - **Contato com o ímã**: a cada passo, a força magnética ao longo do arco do
    pêndulo é comparada com o peso, que puxa de volta. A amostra só continua
    encostada enquanto a atração vence; se ela enfraquece, a amostra se solta.
  - **Paramagnéticos e diamagnéticos** à temperatura ambiente (alumínio, cobre,
    água, bismuto e grafite): o efeito é ampliado 1000× com o aviso
    "Efeito ampliado para ficar visível: na realidade, é milhares de vezes mais
    fraco que no ferro."; a opção **Tamanho real** tira a ampliação.
  - **Linhas de campo** (desligadas no início): poucas linhas finas, só entre o
    polo e a amostra. Elas se concentram dentro do ferro e contornam o
    supercondutor.
  - **Gaussímetro** (sonda que se arrasta) e **Ver por dentro**: domínios
    (ferro), átomos que se alinham um pouco (para), órbitas com pequenos ímãs
    opostos ao campo (dia) e correntes na superfície com B = 0 (supercondutor).
  - **Comparar 4 materiais**: ferro, alumínio, bismuto e supercondutor em quatro
    bancadas iguais, lado a lado, cada uma com o seu selo (no celular, uma por
    vez, com setas).
  - **Grafite levitando**: uma placa de grafite pirolítico flutua sobre uma grade
    de ímãs de neodímio (bismuto, cobre e alumínio não flutuam).
  - **Supercondutor levitando**: abaixo de 92 K expulsa o campo (efeito
    Meissner) e flutua sobre um ímã de neodímio; aquecido, cai.
  - **ⓘ O que está acontecendo?**: as explicações (o tipo de material, a
    ampliação, os ímãs de neodímio usados nas demonstrações reais do bismuto e
    do grafite, o teste do clipe e a pergunta para pensar) ficam numa janela,
    fora do painel.
- **Correntes elétricas**: **Fio**, **Espira** e **Solenoide**, no menu
  **Adicionar**, colocam
  na tela fontes de campo feitas de fio com corrente (ímãs e correntes, juntos,
  até 6). A tela mostra um "corte" pelo meio:
  - **Fio**: um fio reto que atravessa a tela. ⊙ quer dizer corrente **saindo** da
    tela (como a ponta de uma flecha vindo na nossa direção) e ⊗, corrente
    **entrando** (como a cauda da flecha). As linhas de campo são círculos em
    volta do fio.
  - **Espira**: uma volta de fio, de pé, perpendicular à tela. Vemos os dois
    lugares onde o fio fura a tela: a corrente sai por um (⊙) e entra pelo
    outro (⊗).
  - **Solenoide**: uma bobina comprida (10 cm), com muitas voltas. Por dentro, o
    campo é forte e quase uniforme; por fora, parece o campo de um ímã em barra
    (as letras N e S mostram os polos).
- **Controles de cada corrente**: toque na fonte para ajustar a **corrente** (de
  0,5 A a 10 A) e o **número de voltas** (espira: 1 a 20; solenoide: 5 a 40). O
  botão **⇄ Inverter** troca o sentido da corrente. A espira e o solenoide podem
  ser girados; o fio, não (ele é igual em todas as direções).
- **Soma dos campos**: o campo mostrado é sempre a soma dos campos de todos os ímãs
  e correntes (e da Terra, se estiver ligada).
- **Grade de bússolas**: mostra para onde o campo aponta em cada lugar (a ponta
  vermelha é o Norte da agulha). Ligue ou desligue em **Visualizar**.
- **Bússolas avulsas**: **Adicionar → Bússola** cria uma bússola maior, que
  pode ser arrastada pela tela (até 5; toque nela e use **Remover** para tirar).
  A agulha se alinha ao campo total no ponto (ímãs + Terra, se ligada): longe dos
  ímãs ela aponta para o norte e, perto deles, desvia. Como numa bússola de
  verdade, a agulha tem **inércia**: passa um pouco da direção do campo, volta,
  oscila e vai parando.
- **Aviso**: com o campo da Terra desligado e a bússola longe dos ímãs (campo
  menor que 10 µT), aparece um aviso: sem o campo da Terra, a agulha não teria
  para onde apontar.
- **Gaussímetro**: um mostrador digital ligado por um fio a uma **sonda** (uma
  haste fina com o **sensor Hall** na ponta). O campo é medido **na ponta da
  sonda** (a bolinha laranja). Arraste a sonda para medir em outro lugar; o
  mostrador fica parado e também pode ser arrastado. O mostrador mostra **Bx**,
  **By** e **|B|**. Pode haver até 4 gaussímetros (**Adicionar → Gaussímetro**).
- **Eixos: da tela / da sonda**: escolhe em que eixos o visor mostra Bx e By. A
  escolha fica no painel do gaussímetro selecionado, ou tocando na faixa de
  eixos embaixo do visor.
  - **Da tela** (padrão): x para a direita e y para cima, como nos livros.
    Girar a sonda não muda o visor.
  - **Da sonda**: como num sensor real, que mede em relação à própria
    orientação. y aponta ao longo da haste, para a ponta, e x é perpendicular a
    ela. Ao girar a sonda (bolinha na frente da ponta, ↺ e ↻ ou Q e E), Bx e By
    mudam, mas |B| não.

  Pequenos eixos x e y desenhados junto ao visor mostram a convenção em uso e,
  nos eixos da sonda, giram com ela.
- **Unidade**: os botões **µT**, **mT** e **G** (gauss), no mostrador (ou no painel
  do gaussímetro selecionado), escolhem a unidade da leitura, dos gráficos e do CSV
  exportado. 1 mT = 1000 µT, **1 G = 100 µT** e **1 T = 10 000 G**.
- **Mais informações** (ⓘ, no mostrador ou no painel): abre uma janela que explica
  o que é o gaussímetro, como funciona o sensor Hall, por que a posição da sonda
  importa, os eixos da tela e da sonda (o sensor mede em relação à própria
  orientação: girar muda Bx e By, mas não |B|), as unidades e valores para comparar (campo da Terra, ímã de geladeira,
  ímã de neodímio, ressonância magnética).
- **🧮 Como é calculado?** (no painel do gaussímetro selecionado): abre um painel
  ao lado da cena, que continua respondendo enquanto ele está aberto. O painel
  muda de lado para não cobrir a sonda; no celular, fica embaixo ou em cima.
  - **Passo a passo ao vivo**: uma tabela com uma linha por fonte (cada ímã,
    fio, espira e solenoide, e o campo da Terra quando ele entra na medida), com
    Fonte | Distância até a sonda | Bx | By. A última linha, **Total (soma)**,
    traz Bx e By somados. Abaixo aparecem |B| = √(Bx² + By²) com os números e a
    direção (ângulo a partir do eixo x, no sentido anti-horário). Os eixos são
    **x para a direita, y para cima**, e a unidade é a do mostrador. Com a sonda
    girada e o visor nos eixos da sonda, o painel mostra também a conversão
    para esses eixos, que dá exatamente os números do visor. O painel diz qual
    convenção o visor está usando. O visor é calculado a partir desse mesmo
    total.
  - **➚ Vetores**: na ponta da sonda, uma seta para o campo de cada fonte (na
    cor da tabela) e a seta do campo resultante, mais grossa. As parcelas
    também aparecem tracejadas, uma depois da outra, terminando na ponta da
    resultante: é a soma vetorial. Liga e desliga no painel do gaussímetro ou
    no painel "Como é calculado?".
  - **Fórmulas**, em duas abas:
    - **Básico**: superposição, as fórmulas de cada fonte e o limite do modelo.
    - **Avançado**: a fórmula do dipolo, o ímã em barra de tamanho finito
      (polos espalhados pelas faces e a fórmula do campo no eixo de um ímã prismático), os
      polos da ferradura, a lei de Biot–Savart e os eixos da sonda.
- **Gráfico B × tempo** (**Medir → Gráfico**): enquanto o gráfico está aberto, o
  gaussímetro selecionado (ou o primeiro) grava Bx, By e |B| 10 vezes por segundo.
  Mova a sonda ou os ímãs e veja as curvas mudarem. Os botões ⏸/▶ pausam e
  continuam, e **Zerar** apaga a gravação.
- **Medir ao longo de uma linha** (**Medir**): arraste na tela para traçar uma
  linha de A até B. O gráfico **B × distância** mostra |B| ao longo da linha, com a
  **curva teórica** (tracejada) sobreposta: para ímãs, espira e solenoide, a de um
  dipolo ideal; para o fio, μ₀·I/(2π r). Se a ponta A começar perto do centro de um
  ímã, ela se encaixa nele, e a linha se encaixa nas direções de 45° em 45°. As
  pontas A e B podem ser arrastadas depois. Dentro do ímã não há medida.
- **Escala log × log**: o botão **log** mostra o gráfico B × distância em escala
  logarítmica. Uma lei B ∝ 1/r³ vira uma **reta de inclinação −3**, e o simulador
  mostra a inclinação medida (perto do ímã ela não é −3, porque o ímã não é um
  dipolo ideal; para o fio, ela é −1).
- **Incluir o campo da Terra nas medidas** (**Medir**): com o campo da Terra ligado,
  escolha se o gaussímetro mede também o campo da Terra (como um aparelho de
  verdade) ou só o dos ímãs e correntes.
- **Exportar CSV**: salva as medidas do gráfico aberto (B × tempo ou B × distância)
  num arquivo `.csv` que abre no Excel, LibreOffice ou Planilhas Google (separado
  por ponto e vírgula e com vírgula decimal), na unidade escolhida no mostrador.
  As colunas da medida no tempo são as mesmas do phyphox: tempo, Bx, By, Bz e |B|.
- **Importar CSV (phyphox)**: no aplicativo [phyphox](https://phyphox.org),
  exporte os dados do magnetômetro do celular em CSV (vírgula ou ponto e vírgula,
  ponto ou vírgula decimal) e abra o arquivo aqui. Os dados reais aparecem em
  laranja no mesmo gráfico que os simulados, para comparar. Um CSV com distância
  (cm) e campo, por exemplo de medidas feitas com uma régua e um gaussímetro ou
  celular de verdade, vai para o gráfico B × distância. A unidade de cada coluna
  (µT, mT, G ou T, entre parênteses no nome) é convertida automaticamente.
- **Linhas de campo**: ligue ou desligue em **Visualizar**.
- **Campo da Terra**: em **Visualizar**, liga ou desliga, com um controle para a
  intensidade (de 10 a 65 µT). Uma seta no canto da tela indica o **norte
  geográfico** (para cima na tela). Com a Terra ligada e os ímãs longe, todas as
  bússolas apontam para o norte, como na vida real.
- **Régua**: em **Visualizar**, mostra ou esconde uma régua em centímetros. Arraste a
  régua para mover e a bolinha da ponta para girar, e meça distâncias na tela.

**Pelo teclado** (no computador): clique na área da simulação e use as **setas**
para mover o objeto selecionado, **Q** e **E** para girar, **Delete** para remover e
**Esc** para fechar o painel e os menus.

**Ideias de atividades**: traçar uma linha a partir do centro do ímã e ver, na
escala log, que o campo diminui com 1/r³ (inclinação −3), e que perto do ímã isso
deixa de valer; medir no eixo e no "equador" do ímã e comparar (no eixo o campo é
o dobro); girar a sonda sem tirá-la do lugar e ver Bx e By mudarem; ler o mesmo
campo em µT, mT e G e conferir as conversões; repetir a medida com um celular de
verdade e o phyphox, importar o CSV e
comparar com a simulação; aproximar dois ímãs pelos polos iguais e pelos polos
diferentes e comparar as linhas de campo; ligar o campo da Terra e encontrar a
distância a partir da qual a bússola avulsa deixa de "obedecer" ao ímã e passa a
apontar para o norte; desligar o campo da Terra e ver o que acontece com a bússola
longe dos ímãs; com o fio, medir o campo a 2 cm e a 4 cm e verificar que, ao dobrar
a distância, o campo cai pela metade; dobrar a corrente e ver o campo dobrar;
inverter a corrente e ver as bússolas girarem; colocar a sonda dentro do
solenoide e comparar com a conta μ₀·n·I; comparar o solenoide com um ímã em barra.

O campo magnético da Terra, na superfície, fica entre cerca de 25 µT e 65 µT,
dependendo do lugar. O valor para Mossoró pode ser consultado em calculadoras do
campo geomagnético na internet (por exemplo, a da NOAA).

#### Aplicações: Ressonância Magnética

No módulo Campo Magnético, o botão **Aplicações** (no alto da tela) abre a cena
**Ressonância Magnética**: um modelo simplificado, feito para o professor explicar
em sala como funciona o exame. A tela mostra um aparelho de ressonância (um grande
solenoide em corte), uma fatia do corpo com cerca de 30 prótons desenhados como
pequenos ímãs que giram como piões, a bobina receptora e o gráfico **sinal na
bobina × tempo**.

- **Modo Aula**: cinco etapas, com os botões **Anterior** e **Próxima etapa**:
  1. prótons são pequenos ímãs (sem campo, apontam ao acaso);
  2. o campo principal B0 (de 0,5 a 3 T): os prótons tendem a se alinhar e giram
     na frequência de Larmor, f = 42,58 MHz/T × B0;
  3. o pulso de rádio (campo B1 oscilante): só inclina os prótons se a frequência
     do pulso for a de Larmor (tolerância de 0,5%), com o aviso **Em ressonância ✔**
     ou **Fora de ressonância**;
  4. o sinal: depois do pulso, os prótons voltam e induzem uma corrente na bobina
     (lei de Faraday); o tecido A (como gordura) volta antes do tecido B (como
     líquido), o que dá o contraste da imagem;
  5. o gradiente: o campo varia ±3% de um lado ao outro da fatia, cada região gira
     numa frequência diferente (cores) e o pulso escolhe qual faixa responde
     (destacada). Toque num próton para usar a frequência dele no pulso.
- **Modo Livre**: todos os controles juntos (B0, pulso, dois tecidos, gradiente).

O valor real da frequência aparece sempre na tela. A animação é em "câmera lenta":
na realidade, os prótons giram milhões de vezes por segundo. O botão **ⓘ Mais
informações** explica por que não se pode entrar com metal na sala do exame. O
modelo é clássico e simplificado: a descrição completa envolve física quântica.

### No celular

Em telas de celular (até 520 px de largura em pé, ou até 500 px de altura
deitado), o simulador muda o jeito de mostrar as coisas, sem mudar a física:

- **Versão para celular ou para computador**: o botão no topo de todas as
  telas mostra o nome da outra versão (**📱 Versão para celular** no
  computador, **💻 Versão para computador** no celular); um toque troca. Por
  padrão, a versão segue o tamanho da tela. A escolha fica salva no aparelho;
  voltar para a versão do próprio aparelho desfaz a escolha. No
  computador, a **Versão para celular** mostra o simulador numa moldura da
  largura de um celular (360, 390, 412 ou 430 px, em pé ou deitado), para o
  professor ver exatamente o que os alunos veem. No celular, a **Versão para
  computador** desenha a página com 1024 px de largura.
- **Simulação grande**: menus, painéis e explicações ficam em faixas na parte
  de baixo, que podem ser recolhidas. A dica do Campo Magnético pode ser
  fechada (e fica fechada neste aparelho).
- **Gestos**: arrastar com um dedo move os objetos; a **pinça** com dois dedos
  dá zoom (até 4×; o botão ⤢ 1× tira o zoom); **girar dois dedos sobre um
  ímã** o gira (além da bolinha de girar).
- **Bússolas**: a grade tem menos bússolas, maiores.
- **Toques**: botões e alvos de toque têm pelo menos 44 px.
- **Gaussímetro**: o mostrador é menor (só o visor; unidade, eixos e ⓘ ficam no
  painel do objeto) e o botão − o recolhe numa linha com |B|.
- **Gráficos**: tocar no gráfico (B × tempo ou B × distância) o abre em tela
  cheia.
- **Caixas de explicação** ("Como é calculado?", "Como as forças são
  calculadas?", "Mais informações", "Pergunta para pensar"): ocupam no máximo
  um terço da tela e fecham ao tocar fora.
- **Materiais**: em "Comparar 4 materiais", uma bancada por vez, com abas
  e setas (Ferro, Alumínio, Bismuto, Supercondutor). O painel vai para baixo e
  pode ser recolhido, como o da Ressonância Magnética.
- **Celular deitado**: a simulação fica à esquerda e os controles à direita.
- **Desempenho**: menos linhas de campo e, se os quadros ficarem caros num
  celular simples, a animação passa a cerca de 30 quadros por segundo (a
  física continua no tempo real).

---

## Como ver o simulador online

1. Abra o navegador (Chrome, Firefox, Edge, Safari…) no celular ou no computador.
2. Acesse o endereço:

   **https://thaisag.github.io/simulador-eletromagnetismo/**

3. Pronto! Escolha o módulo na página inicial.

Se o endereço mostrar a mensagem "404", o site ainda não foi publicado. Veja a seção
[Configuração do GitHub Pages](#configuração-do-github-pages-feita-uma-única-vez),
mais abaixo.

**Para usar sem internet (por exemplo, na sala de aula):** abra o endereço acima uma
vez enquanto estiver com internet. O navegador guarda uma cópia do simulador e, nas
próximas vezes, ele abre mesmo sem conexão. No celular (Chrome), você também pode
tocar no menu **⋮** e escolher **"Adicionar à tela inicial"** ou **"Instalar app"**:
aparecerá um ícone como o de um aplicativo.

> O site é atualizado automaticamente sempre que o projeto recebe mudanças.

## Como rodar no seu computador

Você só precisa fazer a instalação uma vez.

1. **Instale o Node.js**: entre em <https://nodejs.org>, baixe a versão marcada como
   **LTS** e instale como qualquer outro programa (clique em "Avançar" até o fim).
2. **Baixe o simulador**: nesta página do GitHub, clique no botão verde **Code** e
   depois em **Download ZIP**. Descompacte o arquivo numa pasta (por exemplo, na
   Área de Trabalho).
3. **Abra o terminal nessa pasta**:
   - Windows: abra a pasta descompactada, clique na barra de endereço, digite `cmd`
     e aperte Enter.
   - macOS: clique com o botão direito na pasta e escolha "Novo Terminal na Pasta".
   - Linux: clique com o botão direito dentro da pasta e escolha "Abrir no terminal".
4. **Instale as dependências** (só na primeira vez) digitando e apertando Enter:

   ```bash
   npm install
   ```

5. **Inicie o simulador**:

   ```bash
   npm run dev
   ```

6. O terminal vai mostrar um endereço como `http://localhost:5173/`. Abra esse
   endereço no navegador. Para encerrar, volte ao terminal e aperte `Ctrl` + `C`.

### Outros comandos (para quem desenvolve)

| Comando | O que faz |
| --- | --- |
| `npm test` | roda os testes automáticos (fórmula do dipolo, superposição, tipos de ímã, correntes, linhas de campo, régua, agulha da bússola e medidas do gaussímetro) |
| `npm run build` | gera a versão final do site na pasta `dist/` |
| `npm run preview` | mostra no navegador a versão gerada por `npm run build` |

---

## Física usada

**Ímã em disco** é modelado como um **dipolo magnético** de momento *m* (a
"força" do ímã, em A·m²). O campo em um ponto à posição **r** do centro do ímã é

B = (μ₀ / 4π) · [3(**m**·**r̂**)**r̂** − **m**] / r³

No eixo do ímã isso dá B = μ₀ m / (2π r³), e no plano do meio (equador),
B = μ₀ m / (4π r³). Todo ímã, visto de longe, tem esse campo.

**Ímã em barra** é um ímã de **tamanho finito**: um prisma de 8 cm × 2 cm × 1 cm
**magnetizado por igual**, com M = m/V. A magnetização uniforme equivale a
dois polos espalhados por igual pelas faces das pontas (intensidade +M por área
na face Norte, −M na face Sul). O campo de cada face retangular tem fórmula exata (com atan e
asinh, em `somarPrisma`, `fisica.js`), calculada no plano do meio da altura do
ímã; dentro do ímã soma-se μ₀M, para as linhas de B continuarem por dentro. No
eixo, a uma distância z da face do polo, isso dá a fórmula clássica do ímã
prismático (seção 2a × 2b, comprimento L, Br = μ₀M):

B = (Br/π) · [atan(ab / (z√(a² + b² + z²))) − atan(ab / ((z+L)√(a² + b² + (z+L)²)))]

Longe, é o dipolo de cima (a diferença cai com (L/r)²: 0,3% a 1 m); perto do
polo, o campo é bem maior que o do dipolo (cerca de 5 vezes a 1 cm da face).
Escolhemos os polos espalhados pelas faces, e não uma fileira de dipolos ao longo do eixo,
porque elas são o resultado exato para um ímã magnetizado por igual: a fileira
de dipolos equivale, somada, a um polo pontual no centro de cada face, que
exagera o campo a menos de 1 ou 2 cm do polo. Para poupar contas (celular), a
mais de 12 cm de uma face a integral é feita com 4 pontos de Gauss (diferença
menor que 0,005%); assim as linhas de campo custam o mesmo que com o dipolo.
O mesmo modelo é usado nas linhas, bússolas, gaussímetro, painel "Como é
calculado?" e nas forças entre ímãs.

**Ímã em ferradura** é como um ímã em barra dobrado em "U". Um ímã fino
magnetizado ao longo do comprimento produz o mesmo campo que dois **polos
magnéticos** nas pontas, um Norte (+q) e um Sul (−q):

B = (μ₀ / 4π) · q · **r̂** / r²

O momento equivalente é m = q × (distância entre as pontas).

**Correntes elétricas**: o campo de um fio com corrente vem da **lei de
Biot–Savart**: cada pedacinho *d**l*** do fio, com corrente *I*, contribui com

d**B** = (μ₀ / 4π) · I · d**l** × **r̂** / r²

e o campo total é a soma (integral) de todas essas contribuições. O sentido segue
a **regra da mão direita**: com o polegar no sentido da corrente, os outros dedos
mostram para onde o campo gira. Para os formatos do simulador, a soma tem resultado
exato:

- **Fio reto e longo**: B = μ₀ · I / (2π r), em círculos em volta do fio
  (r = distância ao fio).
- **Espira circular** (raio R = 3 cm, N voltas): em qualquer ponto, o programa usa a
  fórmula exata da integral de Biot–Savart ao longo do círculo (com as chamadas
  integrais elípticas). No centro ela dá B = μ₀ · N · I / (2R).
- **Solenoide** (comprimento L = 10 cm, raio 2 cm, N voltas): é a soma de N
  espiras, uma para cada volta. Num solenoide longo, o campo dentro é
  B = μ₀ · n · I, com n = N / L (voltas por metro). Como o solenoide do
  simulador não é tão longo, no centro o valor é um pouco menor:
  B = μ₀ · n · I · L / √(L² + 4R²).

Para as linhas de campo ficarem leves no celular, longe de um solenoide as voltas
são somadas em 12 grupos (diferença menor que 1%). O gaussímetro e as bússolas usam
sempre a soma completa.

**Superposição**: o campo total é a soma vetorial dos campos de todos os ímãs e
correntes mais o campo da Terra (um campo uniforme, apontando para o norte).

**Gaussímetro**: nos eixos da tela (padrão), Bx = bx e By = −by: o y da tela do
computador cresce para baixo, e o visor usa y para cima. Nos eixos da sonda,
girada de um ângulo a,

Bx = bx · cos a + by · sen a  e  By = bx · sen a − by · cos a

(bx e by são as componentes do campo na tela, com y para baixo, no ponto da
ponta da sonda). A curva teórica do gráfico
B × distância é a de dipolos ideais (para a barra também: perto do polo, a curva
simulada fica acima da teórica): B = (μ₀ / 4π) · |3(m·r̂)r̂ − m| / r³, que
vale μ₀m/(2π r³) no eixo e μ₀m/(4π r³) no equador. O momento m é o do ímã (para a
ferradura, a soma dos polos) ou N·I·πR² (espira e solenoide). A inclinação na
escala log × log é calculada por regressão linear de log B contra log d.

**Agulha da bússola avulsa**: o campo exerce na agulha um torque que a puxa para a
direção do campo, e o atrito a freia. A equação do movimento é

θ'' = ω₀² · sen(φ − θ) − γ · θ'

(θ = ângulo da agulha, φ = ângulo do campo). A frequência ω₀ cresce com a raiz
quadrada do campo: perto dos ímãs a agulha oscila mais rápido. Quem configurou o
sistema para "reduzir movimento" vê a agulha já alinhada, sem oscilar.

**Linhas de campo**: são calculadas passo a passo, seguindo a direção do campo
total (método numérico do ponto médio). Onde a linha faz uma curva fechada (perto
de um fio), o passo fica menor.

Tamanhos: o ímã em barra tem 8 cm, a ferradura 7,8 cm, o disco 3 cm de diâmetro,
e a tela mostra uma região de cerca de 30 cm. Como em todo modelo simplificado,
os valores muito perto dos ímãs são aproximados. Nas correntes, a conta é exata
para o modelo (fio longo, espiras circulares); o solenoide é tratado como N espiras
separadas, e não como uma hélice.

### Testes automáticos

Os testes ficam na pasta `tests/` e rodam com `npm test`. Eles verificam, entre
outras coisas:

- o campo do dipolo comparado com a fórmula analítica no eixo e no equador
  (`fisica.test.js`);
- a **superposição**: o campo de dois dipolos é a soma dos campos de cada um; dois
  ímãs iguais no mesmo eixo dobram o campo no meio; dois polos Norte frente a frente
  anulam o campo no meio; o campo da Terra é somado corretamente
  (`superposicao.test.js`);
- os tipos de ímã: a ferradura vista de longe é igual a um dipolo, e entre as pontas
  o campo vai do Norte para o Sul; o **ímã em barra** confere, no eixo perto do
  polo, com a fórmula analítica do ímã prismático (também para os pedaços), fora
  do eixo com a soma de milhares de dipolos do volume, no centro com B = Br menos
  o campo das faces, e longe com o dipolo (`imas.test.js`, `util-prisma.js`);
- a **versão para celular** (`celular.test.js`): a escolha da versão é salva e
  desfeita ao voltar para a versão do aparelho; o botão leva à outra versão; celulares de 360 a 430 px, em pé e deitados, usam a
  versão para celular e o computador não; a moldura aparece só no computador;
  a pinça mantém sob os dedos o ponto que estava sob eles e não sai do mundo;
  girar os dedos gira o ímã do mesmo tanto; a animação só economiza quadros no
  celular; o mostrador do gaussímetro é menor no celular; menos linhas de campo
  com densidade menor;
- as linhas de campo calculadas numericamente seguem a curva exata do dipolo,
  r = C·sen²θ, e saem do polo Norte para chegar ao polo Sul (`linhas.test.js`);
- as marcas da régua correspondem à escala da tela (`regua.test.js`);
- as **correntes** (`correntes.test.js`): o campo do fio é igual a μ₀·I/(2π r) a
  várias distâncias, gira pela regra da mão direita e inverte quando a corrente
  inverte; no centro da espira, B = μ₀·N·I/(2R); dentro de um solenoide longo
  (1 m, 1000 voltas), B = μ₀·n·I; as fórmulas do fio e da espira conferem com a
  soma numérica direta da lei de Biot–Savart, pedacinho por pedacinho; de longe, a
  espira se comporta como um ímã (dipolo de momento N·I·πR²); o solenoide tem polo
  Norte do lado para onde o campo aponta, como um ímã em barra;
- as linhas de campo do fio são círculos fechados em volta dele, e as do solenoide
  e da espira passam por dentro deles (`linhas.test.js`);
- o painel **Como é calculado?** (`calculo.test.js`):
  - a convenção dos eixos (ímã com o N à direita: sonda à direita do N dá
    Bx > 0 e By ≈ 0; acima do centro, Bx < 0 e By ≈ 0; a Terra e o fio também
    são conferidos);
  - as fórmulas do painel comparadas ao cálculo (dipolo no eixo e na
    perpendicular, fio, centro da espira, solenoide cerca de 7% abaixo de
    μ0·N·i/L, ferradura de longe);
  - o total da tabela é a soma das linhas e é igual ao que o visor mostra, em
    todas as unidades e com a sonda girada;
  - o seletor de eixos:
    - o padrão é "da tela";
    - nos eixos da tela, com o ímã com N à direita e a sonda no eixo à direita
      do N, Bx > 0 e By ≈ 0, girando a sonda ou não;
    - nos eixos da sonda, girar muda Bx e By, mas não |B|;
- o **gráfico B × distância** (`medidas.test.js`): no eixo e no equador do ímã, a
  medida segue μ₀m/(2π r³) e μ₀m/(4π r³); B · r³ é constante e, ao dobrar a
  distância, o campo cai para 1/8; na escala log × log a inclinação é −3 (em
  qualquer direção), perto do solenoide não é e longe dele volta a ser; para o fio
  a inclinação é −1; dentro do ímã não há ponto; com a Terra incluída, longe dos
  ímãs a medida tende ao campo da Terra; ao girar a sonda, Bx e By mudam mas |B|
  não; as **unidades** do gaussímetro (1 G = 100 µT, 1 mT = 1000 µT,
  1 T = 10 000 G) e a escrita dos valores; e o CSV exportado (em µT, mT ou G) e os
  CSVs do phyphox (inglês, português, vírgula, ponto e vírgula, tabulação, sem
  cabeçalho, colunas em gauss ou tesla) são lidos corretamente;
- a agulha da bússola avulsa se alinha ao campo, oscila com amplitude cada vez
  menor, oscila mais rápido em campo mais forte, gira pelo caminho mais curto e o
  aviso "sem o campo da Terra" aparece só quando deve (`agulha.test.js`);
- **quebrar o ímã** (`quebrar.test.js`): para barra, ferradura e disco e para
  cada corte (atravessando os polos, ao longo dos polos e as pernas da
  ferradura), os pedaços ocupam exatamente o lugar do ímã, dividem a força
  dele e, longe, valem o ímã inteiro; atravessando os polos os pedaços se
  atraem e ao longo dos polos se repelem (força calculada); cada pedaço tem um N
  e um S (na ferradura, o polo novo fica na face do corte); juntar devolve o
  ímã original; a linha tracejada de cada corte atravessa o ímã; os domínios
  ficam dentro do ímã e apontam do S para o N. Na barra, cada pedaço tem metade do comprimento e
  da força e continua com polo Norte e polo Sul (na fresta do corte, o campo vai
  do novo Norte para o novo Sul); longe, os pedaços encostados valem a barra
  inteira; dá para quebrar até pedaços de 1 cm; juntar encaixa os pedaços na
  ordem original e devolve o ímã inteiro; e os domínios de cada pedaço são os
  mesmos que ele tinha antes de quebrar;
- a **interação entre ímãs** (`interacao.test.js`): dipolos coaxiais com polos
  opostos frente a frente se atraem e com polos iguais se repelem (força
  6K/r⁴); F_AB = −F_BA e a soma das forças e dos torques de todos os tipos de
  ímã é zero; longe, a força entre barras é a de dois dipolos e, no contato, é
  finita; um ímã livre num campo uniforme gira até alinhar e não se desloca;
  duas barras se aproximam, encostam sem se atravessar e se alinham; ímã fixado
  não se move e ímãs distantes ficam parados pelo atrito; pedaços cortados
  atravessando os polos voltam a se atrair e ao longo dos polos se afastam; um
  fio age sobre o ímã sem se mover; a Terra não entra na interação;
- o painel **Como as forças são calculadas?** (`forcas-explicadas.test.js`): a
  soma das forças da tabela, fonte por fonte, é a força resultante da
  simulação; o ímã não aparece na própria tabela; dobrando a distância entre
  dois discos, a força fica entre 15 e 16,5 vezes menor; atrai/repele e o
  sinal de Fy (y para cima na tabela);
- as **referências bibliográficas** (`referencias.test.js`): as citações no
  formato (AUTOR, ano) dos painéis "Como as forças são calculadas?", "Como é
  calculado?" e "Mais informações" do gaussímetro usam só obras de
  `src/referencias.js`, sem número de página ou seção; cada painel termina com
  a lista "Referências" (ABNT, em ordem alfabética) exatamente das obras
  citadas nele; cada ideia traz a sua fonte;
- a **robustez da interação** (`robustez.test.js`): os pedaços nascem sem se
  sobrepor; quebrar ao longo dos polos com a interação ligada (mesmo com passos
  de tempo nulos) não gera NaN; ímãs sobrepostos não geram forças infinitas e a
  velocidade fica limitada; um ímã empurrado para a borda para na borda; um
  valor NaN é desfeito com aviso no console; e o campo em todos os pontos da
  grade é sempre um número finito;
- a **estabilidade da interação** (`estabilidade.test.js`): um ímã livre num campo
  uniforme gira, se alinha (passando no máximo 10° do alinhamento) e para em
  poucos segundos; um ímã não sofre força nem torque do próprio campo; dois
  pedaços que se atraem terminam encostados face com face, alinhados, sem
  sobreposição e parados; ímãs lado a lado com polos invertidos se grudam N ao
  lado de S; pedaços sobrepostos se separam suavemente; e, em 10 segundos de
  simulação com vários ímãs e pedaços, nenhum par fica sobreposto e tudo para;
- a **ressonância magnética** (`ressonancia.test.js`): a frequência de Larmor
  (1,5 T → cerca de 63,9 MHz; 3 T → cerca de 127,7 MHz) é proporcional ao campo;
  a condição de ressonância (tolerância de 0,5%) aceita a frequência certa e recusa
  as erradas; o pulso na frequência certa deixa os prótons a 90° e fora dela quase
  não age; o tecido A volta antes do B; com o gradiente, cada faixa da fatia
  ressoa sozinha;
- os **materiais no campo magnético** (`materiais.test.js`): a força é atrativa
  (para o ímã) para χ > 0 e repulsiva para χ < 0; o ferro é linear em campo
  fraco e satura em Ms (nunca passa dela); acima de 770 °C vira paramagnético; o
  aço fica magnetizado e o ferro doce não; dentro do supercondutor B = 0 e dentro
  do ferro o campo é cerca de 3× o de fora; o supercondutor levita só abaixo de
  Tc e só o grafite flutua sobre a grade de neodímio;
- o **ímã de neodímio em bloco** e o **teste do clipe** (`materiais.test.js`):
  cerca de 0,5 T junto à face, o mesmo valor da fórmula exata do prisma no
  eixo; o aço afastado do ímã segura o clipe e o ferro doce não; o selo
  (atraída, repelida ou quase nada) segue o sinal da força e o limiar de 1°;
- o **pêndulo de Curie** (`materiais.test.js`):
  - ferro a 25 °C encosta no ímã; ferro a 1000 °C se solta e volta a pender;
    ferro resfriado de 1000 °C para 25 °C volta a encostar;
  - o mesmo ciclo vale para níquel, cobalto, gadolínio, magnetita e o ímã de
    neodímio;
  - acima de Tc não há ampliação, χ segue a lei de Curie–Weiss e a atração cai
    pelo menos 100 vezes;
  - o contato solta quando a atração enfraquece;
  - o ímã de neodímio aquecido acima de Tc e resfriado longe de outros ímãs não
    volta a ser ímã.

## Tecnologia

- HTML5 Canvas 2D e JavaScript puro, empacotados com [Vite](https://vite.dev).
- PWA (funciona offline) com [vite-plugin-pwa](https://vite-pwa-org.netlify.app).
- Fontes [Fredoka](https://github.com/hafontia/Fredoka-One) (títulos) e
  [Nunito](https://github.com/googlefonts/nunitofont) (resto do texto), guardadas no
  projeto em WOFF2 (`src/fontes`, licença SIL OFL 1.1) e incluídas no cache
  offline; símbolos que não existem nelas (⊙, ⊗, Φ, ε, ω) usam a fonte do sistema.
- Testes com [Vitest](https://vitest.dev).
- Publicação automática no GitHub Pages pelo GitHub Actions
  (`.github/workflows/publicar.yml`).

### Estrutura das pastas

```
index.html                         página principal
public/                            ícones do aplicativo
src/main.js                        navegação entre as páginas
src/versao.js                      versão para celular ou computador (botão da versão e moldura de celular)
src/tela.js                        celular em pé ou deitado, ritmo da animação, gestos de dois dedos
src/estilo.css                     aparência
src/fontes.js                      redesenha os canvas quando as fontes terminam de carregar
src/fontes/                        arquivos das fontes (WOFF2) e licenças
src/referencias.js                 referências bibliográficas (ABNT) e citações dos painéis
src/paginas/inicio.js              página inicial com os módulos
src/modulos/campo-magnetico/       módulo Campo Magnético
  fisica.js                        cálculo do campo (dipolo, polo, Terra, soma)
  biot-savart.js                   campo das correntes (lei de Biot–Savart)
  imas.js                          tipos de ímã: barra, ferradura e disco
  correntes.js                     fontes de corrente: fio, espira e solenoide
  fontes.js                        junta ímãs e correntes
  linhas.js                        cálculo das linhas de campo
  regua.js                         marcas da régua em centímetros
  agulha.js                        movimento da agulha da bússola avulsa
  medidas.js                       gaussímetro (leitura e unidades), medida ao longo da linha e CSV
  quebrar.js                       quebrar os ímãs (dois cortes), juntar os pedaços e domínios magnéticos
  interacao.js                     interação entre ímãs: forças, torques, movimento na mesa e contatos
  forcas-explicadas.js             "Como as forças são calculadas?": textos e forças fonte por fonte
  info-gaussimetro.js              texto da janela "Mais informações" do gaussímetro
  calculo.js                       "Como é calculado?": campo fonte por fonte, soma e textos do passo a passo
  textos-calculo.js                fórmulas das abas Básico e Avançado
  grafico.js                       desenho dos gráficos (escala linear e log)
  painel-grafico.js                painel dos gráficos B × tempo e B × distância
  desenho.js                       desenho na tela (Canvas 2D)
  simulacao.js                     menus, toques e arrastes
src/modulos/ressonancia/           cena Ressonância Magnética (Aplicações)
  fisica.js                        frequência de Larmor, ressonância e animação dos prótons
  textos.js                        textos das etapas e de "Mais informações"
  desenho.js                       desenho do aparelho, prótons, bobina e campo B1
  cena.js                          modos Aula e Livre, controles e animação
src/modulos/materiais/             cena Materiais no campo magnético
  fisica.js                        susceptibilidades, magnetização, força, ímãs, pêndulos, clipe e levitação
  textos.js                        descrições, aviso de ampliação, neodímio, clipe e pergunta
  desenho.js                       bancada, ímãs, amostras, selo, termômetro, clipe, lupa e levitação
  cena.js                          painel, montagens, arrastes, janela ⓘ e animação
tests/                             testes automáticos
```

### Configuração do GitHub Pages (feita uma única vez)

1. No GitHub, em **Settings → Pages → Build and deployment → Source**, escolha
   **GitHub Actions**.
2. As mudanças precisam estar na branch `main` (por exemplo, aprovando o *pull
   request* com as alterações).

A partir daí, cada mudança na branch `main` é testada e publicada
automaticamente. Para acompanhar, abra a aba **Actions** do repositório: um
✅ verde indica que o site foi publicado; um ❌ vermelho indica que algum teste
falhou e, nesse caso, o site continua com a versão anterior.

## Licença

[MIT](LICENSE).
