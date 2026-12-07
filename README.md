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

- **Ímã**: arraste para mover; arraste a bolinha redonda na ponta do polo Norte para
  girar (ou use os botões ↺ e ↻).
- **Bússolas**: uma grade de bússolas mostra para onde o campo aponta em cada lugar
  (a ponta vermelha é o Norte da agulha).
- **Sensor**: arraste o círculo verde para medir a intensidade do campo, em
  microtesla (µT). A seta verde mostra a direção do campo naquele ponto.
- **Linhas de campo**: botão para mostrar ou esconder.
- **Força do ímã**: controle deslizante para deixar o ímã mais fraco ou mais forte.

Para comparar: o campo magnético da Terra em Mossoró vale cerca de 25 a 30 µT.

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
| `npm test` | roda os testes automáticos, que comparam o campo calculado com a fórmula do dipolo |
| `npm run build` | gera a versão final do site na pasta `dist/` |
| `npm run preview` | mostra no navegador a versão gerada por `npm run build` |

---

## Física usada

O ímã é modelado como um **dipolo magnético** de momento *m* (em A·m²). O campo em
um ponto à posição **r** do centro do ímã é

B = (μ₀ / 4π) · [3(**m**·**r̂**)**r̂** − **m**] / r³

No eixo do ímã isso dá B = μ₀ m / (2π r³), e no plano do meio (equador),
B = μ₀ m / (4π r³). As linhas de campo são desenhadas com a equação exata
r = C·sen²θ. Os testes automáticos (`tests/fisica.test.js`) verificam esses
resultados.

O ímã tem 8 cm de comprimento e a tela mostra uma região de cerca de 30 cm.
Como em todo modelo de dipolo, os valores muito perto do ímã são aproximados.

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
  fisica.js                        cálculo do campo (dipolo)
  simulacao.js                     desenho e interação
tests/fisica.test.js               testes automáticos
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
