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

- **Vários ímãs**: use os botões **Adicionar** para colocar ímãs na tela (até 6).
  Há três tipos: **barra**, **ferradura** e **disco**.
- **Controles de cada ímã**: toque (ou clique) num ímã para selecioná-lo. Aparece um
  painel com a **força** do ímã, os botões de **girar** (↺ e ↻) e o botão
  **Remover**. Para mover, arraste o ímã; para girar, arraste também a bolinha
  redonda que aparece na frente do ímã selecionado.
- **Soma dos campos**: o campo mostrado é sempre a soma dos campos de todos os ímãs
  (e da Terra, se estiver ligada).
- **Grade de bússolas**: mostra para onde o campo aponta em cada lugar (a ponta
  vermelha é o Norte da agulha). Um botão mostra ou esconde a grade.
- **Bússolas avulsas**: o botão **Adicionar → Bússola** cria uma bússola maior, que
  pode ser arrastada pela tela (até 5; toque nela e use **Remover** para tirar).
  A agulha se alinha ao campo total no ponto (ímãs + Terra, se ligada): longe dos
  ímãs ela aponta para o norte e, perto deles, desvia. Como numa bússola de
  verdade, a agulha tem **inércia**: passa um pouco da direção do campo, volta,
  oscila e vai parando.
- **Aviso**: com o campo da Terra desligado e a bússola longe dos ímãs (campo
  menor que 10 µT), aparece um aviso: sem o campo da Terra, a agulha não teria
  para onde apontar.
- **Sensor**: arraste o círculo verde para medir a intensidade do campo, em
  microtesla (µT). A seta verde mostra a direção do campo naquele ponto.
- **Linhas de campo**: botão para mostrar ou esconder.
- **Campo da Terra**: botão para ligar ou desligar, com um controle para a
  intensidade (de 10 a 65 µT). Uma seta no canto da tela indica o **norte
  geográfico** (para cima na tela). Com a Terra ligada e os ímãs longe, todas as
  bússolas apontam para o norte, como na vida real.
- **Régua**: botão para mostrar ou esconder uma régua em centímetros. Arraste a
  régua para mover e a bolinha da ponta para girar, e meça distâncias na tela.

**Pelo teclado** (no computador): clique na área da simulação e use as **setas**
para mover o ímã ou a bússola selecionada, **Q** e **E** para girar, **Delete** para remover e
**Esc** para fechar o painel.

**Ideias de atividades**: medir com o sensor e a régua como o campo diminui quando
nos afastamos do ímã; aproximar dois ímãs pelos polos iguais e pelos polos
diferentes e comparar as linhas de campo; ligar o campo da Terra e encontrar a
distância a partir da qual a bússola avulsa deixa de "obedecer" ao ímã e passa a
apontar para o norte; desligar o campo da Terra e ver o que acontece com a bússola
longe dos ímãs.

O campo magnético da Terra, na superfície, fica entre cerca de 25 µT e 65 µT,
dependendo do lugar. O valor para Mossoró pode ser consultado em calculadoras do
campo geomagnético na internet (por exemplo, a da NOAA).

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
| `npm test` | roda os testes automáticos (fórmula do dipolo, superposição, tipos de ímã, linhas de campo, régua e agulha da bússola) |
| `npm run build` | gera a versão final do site na pasta `dist/` |
| `npm run preview` | mostra no navegador a versão gerada por `npm run build` |

---

## Física usada

**Ímã em barra e ímã em disco** são modelados como um **dipolo magnético** de
momento *m* (a "força" do ímã, em A·m²). O campo em um ponto à posição **r** do
centro do ímã é

B = (μ₀ / 4π) · [3(**m**·**r̂**)**r̂** − **m**] / r³

No eixo do ímã isso dá B = μ₀ m / (2π r³), e no plano do meio (equador),
B = μ₀ m / (4π r³).

**Ímã em ferradura** é como um ímã em barra dobrado em "U". Um ímã fino
magnetizado ao longo do comprimento produz o mesmo campo que dois **polos
magnéticos** nas pontas, um Norte (+q) e um Sul (−q):

B = (μ₀ / 4π) · q · **r̂** / r²

O momento equivalente é m = q × (distância entre as pontas).

**Superposição**: o campo total é a soma vetorial dos campos de todos os ímãs
mais o campo da Terra (um campo uniforme, apontando para o norte).

**Agulha da bússola avulsa**: o campo exerce na agulha um torque que a puxa para a
direção do campo, e o atrito a freia. A equação do movimento é

θ'' = ω₀² · sen(φ − θ) − γ · θ'

(θ = ângulo da agulha, φ = ângulo do campo). A frequência ω₀ cresce com a raiz
quadrada do campo: perto dos ímãs a agulha oscila mais rápido. Quem configurou o
sistema para "reduzir movimento" vê a agulha já alinhada, sem oscilar.

**Linhas de campo**: são calculadas passo a passo, seguindo a direção do campo
total (método numérico do ponto médio).

Tamanhos: o ímã em barra tem 8 cm, a ferradura 7,8 cm, o disco 3 cm de diâmetro,
e a tela mostra uma região de cerca de 30 cm. Como em todo modelo simplificado,
os valores muito perto dos ímãs são aproximados.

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
  o campo vai do Norte para o Sul (`imas.test.js`);
- as linhas de campo calculadas numericamente seguem a curva exata do dipolo,
  r = C·sen²θ, e saem do polo Norte para chegar ao polo Sul (`linhas.test.js`);
- as marcas da régua correspondem à escala da tela (`regua.test.js`);
- a agulha da bússola avulsa se alinha ao campo, oscila com amplitude cada vez
  menor, oscila mais rápido em campo mais forte, gira pelo caminho mais curto e o
  aviso "sem o campo da Terra" aparece só quando deve (`agulha.test.js`).

## Tecnologia

- HTML5 Canvas 2D e JavaScript puro, empacotados com [Vite](https://vite.dev).
- PWA (funciona offline) com [vite-plugin-pwa](https://vite-pwa-org.netlify.app).
- Testes com [Vitest](https://vitest.dev).
- Publicação automática no GitHub Pages pelo GitHub Actions
  (`.github/workflows/publicar.yml`).

### Estrutura das pastas

```
index.html                         página principal
public/                            ícones do aplicativo
src/main.js                        navegação entre as páginas
src/estilo.css                     aparência
src/paginas/inicio.js              página inicial com os módulos
src/modulos/campo-magnetico/       módulo Campo Magnético
  fisica.js                        cálculo do campo (dipolo, polo, Terra, soma)
  imas.js                          tipos de ímã: barra, ferradura e disco
  linhas.js                        cálculo das linhas de campo
  regua.js                         marcas da régua em centímetros
  agulha.js                        movimento da agulha da bússola avulsa
  desenho.js                       desenho na tela (Canvas 2D)
  simulacao.js                     botões, toques e arrastes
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
