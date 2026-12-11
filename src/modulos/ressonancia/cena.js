/**
 * Cena "Ressonância Magnética" (aplicação do módulo Campo Magnético).
 * Modelo simplificado para o Ensino Médio, com dois modos:
 *  - Aula: cinco etapas, com "Anterior" e "Próxima etapa";
 *  - Livre: todos os controles liberados.
 */
import { aoCarregarFontes } from '../../fontes.js';
import { htmlAlcaPainel, ligarAlcaPainel } from '../../tela.js';
import {
  B0,
  DURACAO_PULSO,
  GRADIENTE_RELATIVO,
  avancar,
  campoNaPosicao,
  criarProtons,
  desalinhar,
  emRessonancia,
  equilibrar,
  frequenciaDoProton,
  frequenciaLarmor,
  sinalDaBobina,
  vezesCampoTerra,
} from './fisica.js';
import { ETAPAS, NOTA_MODELO, NOTA_REALIDADE, TEXTO_INFO } from './textos.js';
import {
  calcularLayout,
  corDaFrequencia,
  desenharAparelho,
  desenharB1,
  desenharBobinaReceptora,
  desenharFatia,
  desenharProton,
  geometriaAparelho,
} from './desenho.js';
import { desenharGrafico } from '../campo-magnetico/grafico.js';

/** Faixa do controle da frequência do pulso (MHz). */
const PULSO = { min: 15, max: 140, passo: 0.05, ajuste: 0.1 };
/** Janela de tempo do gráfico (s da animação). */
const JANELA_S = 12;

const formatoMHz = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatoT = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const formatoInteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const mhz = (f) => `${formatoMHz.format(f)} MHz`;
const tesla = (b) => `${formatoT.format(b)} T`;

/** O que cada etapa mostra e quais controles libera. */
const CONFIG_ETAPAS = [
  { b0Ligado: false, controles: [] },
  { b0Ligado: true, voltar: true, controles: ['b0'] },
  { b0Ligado: true, voltar: false, controles: ['b0', 'pulso', 'recomecar'], fPulso: 'fora' },
  { b0Ligado: true, voltar: true, doisTecidos: true, controles: ['b0', 'pulso', 'recomecar'], fPulso: 'larmor' },
  {
    b0Ligado: true,
    voltar: true,
    doisTecidos: true,
    gradiente: true,
    controles: ['b0', 'pulso', 'gradiente', 'recomecar'],
    fPulso: 'coluna',
  },
];
const CONFIG_LIVRE = {
  b0Ligado: true,
  voltar: true,
  doisTecidos: true,
  controles: ['ligar-b0', 'b0', 'pulso', 'gradiente', 'recomecar'],
  fPulso: 'larmor',
};

export function montarRessonancia(raiz) {
  raiz.innerHTML = `
    <section class="simulacao cena-rm" aria-labelledby="titulo-rm">
      <header class="barra-topo">
        <a class="voltar" href="#/campo-magnetico">← Campo Magnético</a>
        <h1 id="titulo-rm">Ressonância Magnética</h1>
        <button type="button" class="botao pequeno secundario botao-info" data-acao="info" aria-label="Mais informações">ⓘ<span class="longo"> Mais informações</span></button>
      </header>
      <div class="rm-corpo">
        <div class="rm-area">
          <canvas role="img" aria-label="Aparelho de ressonância magnética em corte: um grande solenoide com uma fatia do corpo dentro, cerca de 30 prótons desenhados como pequenos ímãs, e uma bobina receptora ligada a um gráfico do sinal pelo tempo."></canvas>
        </div>
        <aside class="rm-painel">
          ${htmlAlcaPainel()}
          <div class="rm-modos" role="tablist" aria-label="Modo">
            <button type="button" role="tab" class="aba" data-acao="modo-aula" aria-selected="true">Aula</button>
            <button type="button" role="tab" class="aba" data-acao="modo-livre" aria-selected="false">Livre</button>
          </div>
          <div class="rm-etapa">
            <p class="rm-contador" data-saida="contador"></p>
            <h2 data-saida="titulo-etapa"></h2>
            <p class="rm-texto" data-saida="texto-etapa"></p>
          </div>
          <div class="rm-controles">
            <button type="button" class="opcao-menu" data-controle="ligar-b0" data-acao="ligar-b0" aria-pressed="true"><span class="caixinha" aria-hidden="true"></span>Campo principal B0 ligado</button>
            <label class="controle-deslizante" data-controle="b0">
              <span>B0</span>
              <input type="range" min="${B0.min}" max="${B0.max}" step="${B0.passo}" value="${B0.padrao}" data-acao="b0">
              <output data-saida="b0"></output>
            </label>
            <div class="rm-pulso" data-controle="pulso">
              <label class="controle-deslizante">
                <span>Pulso</span>
                <input type="range" min="${PULSO.min}" max="${PULSO.max}" step="${PULSO.passo}" value="55" data-acao="f-pulso" aria-label="Frequência do pulso de rádio (MHz)">
                <output data-saida="f-pulso"></output>
              </label>
              <div class="rm-linha">
                <button type="button" class="botao pequeno secundario" data-acao="menos" aria-label="Diminuir 0,1 MHz">−0,1</button>
                <button type="button" class="botao pequeno secundario" data-acao="mais" aria-label="Aumentar 0,1 MHz">+0,1</button>
                <button type="button" class="botao pequeno secundario" data-acao="sintonizar">Usar a frequência de Larmor</button>
              </div>
              <div class="rm-linha">
                <button type="button" class="botao" data-acao="pulso">Emitir pulso de rádio</button>
                <span class="rm-indicador" data-saida="indicador" aria-live="polite"></span>
              </div>
            </div>
            <button type="button" class="opcao-menu" data-controle="gradiente" data-acao="gradiente" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Gradiente ligado</button>
            <button type="button" class="botao pequeno secundario" data-controle="recomecar" data-acao="recomecar">↺ Recomeçar</button>
          </div>
          <div class="rm-calculo">
            <p data-saida="calculo"></p>
            <p class="rm-realidade">${NOTA_REALIDADE}</p>
          </div>
          <nav class="rm-nav" aria-label="Etapas da aula">
            <button type="button" class="botao secundario" data-acao="anterior">← Anterior</button>
            <button type="button" class="botao" data-acao="proxima">Próxima etapa →</button>
          </nav>
          <p class="rm-rodape-painel" aria-hidden="true">${NOTA_MODELO}</p>
        </aside>
      </div>
      <p class="rm-rodape">${NOTA_MODELO}</p>
      <dialog class="janela-info" aria-labelledby="titulo-info">
        <div class="caixa-info">
          <button type="button" class="fechar" data-acao="fechar-info" aria-label="Fechar">✕</button>
          <div class="texto-info">${TEXTO_INFO}</div>
          <div class="rodape-info"><button type="button" class="botao" data-acao="fechar-info">Fechar</button></div>
        </div>
      </dialog>
    </section>
  `;

  const $ = (sel) => raiz.querySelector(sel);
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const entradaB0 = $('[data-acao="b0"]');
  const entradaPulso = $('[data-acao="f-pulso"]');
  const botaoPulso = $('[data-acao="pulso"]');
  const janelaInfo = $('.janela-info');
  const saida = (nome) => $(`[data-saida="${nome}"]`);

  // ---- Estado ----
  const cena = {
    b0Ligado: false,
    b0: B0.padrao,
    gradiente: false,
    doisTecidos: false,
    voltar: false,
    pulso: false,
    fPulso: 55,
    fasePulso: 0,
  };
  let modo = 'aula';
  let etapa = 0; // 0 a 4
  let config = CONFIG_ETAPAS[0];
  let protons = criarProtons();
  let pulsoRestante = 0;
  let tempo = 0; // s da animação
  let amostras = []; // { t, sinal, a, b }
  let largura = 0;
  let altura = 0;
  let animando = false;
  let ultimoQuadro = 0;
  let desmontado = false;

  const fLarmor = () => frequenciaLarmor(cena.b0);

  // ---- Etapas e modos ----
  function aplicarConfig(c, { novosProtons = false } = {}) {
    config = c;
    Object.assign(cena, {
      b0Ligado: c.b0Ligado,
      gradiente: !!c.gradiente,
      doisTecidos: !!c.doisTecidos,
      voltar: !!c.voltar,
      pulso: false,
      fasePulso: 0,
    });
    pulsoRestante = 0;
    if (novosProtons) protons = criarProtons({ semente: 7 + etapa });
    if (!c.b0Ligado || c === CONFIG_ETAPAS[1]) desalinhar(protons);
    else equilibrar(protons);
    if (c.fPulso === 'fora') cena.fPulso = Math.round(frequenciaLarmor(cena.b0) * 0.86);
    else if (c.fPulso === 'larmor') cena.fPulso = arredondar(fLarmor());
    else if (c.fPulso === 'coluna') {
      const p = protons.find((q) => q.coluna === 1);
      cena.fPulso = arredondar(frequenciaDoProton(p, cena));
    }
    tempo = 0;
    amostras = [];
    atualizarPainel();
    redesenhar();
  }

  const arredondar = (f) => Math.round(f / PULSO.passo) * PULSO.passo;

  function irParaEtapa(n) {
    etapa = Math.max(0, Math.min(ETAPAS.length - 1, n));
    // a etapa 1 começa com prótons novos, ao acaso
    aplicarConfig(CONFIG_ETAPAS[etapa], { novosProtons: etapa === 0 });
  }

  function mudarModo(novo) {
    modo = novo;
    if (modo === 'aula') irParaEtapa(etapa);
    else aplicarConfig(CONFIG_LIVRE);
  }

  // ---- Painel (HTML) ----
  function atualizarPainel() {
    const aula = modo === 'aula';
    $('[data-acao="modo-aula"]').setAttribute('aria-selected', String(aula));
    $('[data-acao="modo-livre"]').setAttribute('aria-selected', String(!aula));
    $('.rm-etapa').hidden = !aula;
    $('.rm-nav').hidden = !aula;
    if (aula) {
      saida('contador').textContent = `Etapa ${etapa + 1} de ${ETAPAS.length}`;
      saida('titulo-etapa').textContent = ETAPAS[etapa].titulo;
      saida('texto-etapa').textContent = ETAPAS[etapa].texto;
      $('[data-acao="anterior"]').disabled = etapa === 0;
      $('[data-acao="proxima"]').disabled = etapa === ETAPAS.length - 1;
    }
    for (const el of raiz.querySelectorAll('[data-controle]')) {
      el.hidden = !config.controles.includes(el.dataset.controle);
    }
    $('[data-acao="ligar-b0"]').setAttribute('aria-pressed', String(cena.b0Ligado));
    $('[data-acao="gradiente"]').setAttribute('aria-pressed', String(cena.gradiente));
    entradaB0.value = String(cena.b0);
    entradaB0.disabled = !cena.b0Ligado;
    saida('b0').textContent = tesla(cena.b0);
    entradaPulso.value = String(cena.fPulso);
    saida('f-pulso').textContent = mhz(cena.fPulso);
    const podePulsar = cena.b0Ligado && !cena.pulso;
    botaoPulso.disabled = !podePulsar;
    botaoPulso.textContent = cena.pulso ? 'Pulso em andamento…' : 'Emitir pulso de rádio';
    for (const a of ['menos', 'mais', 'sintonizar']) $(`[data-acao="${a}"]`).disabled = !cena.b0Ligado;
    atualizarCalculo();
    atualizarIndicador();
  }

  function atualizarCalculo() {
    const el = saida('calculo');
    if (!cena.b0Ligado) {
      el.textContent = 'B0 desligado: sem campo, os prótons não giram em torno de uma direção (f = 0).';
      return;
    }
    const f = fLarmor();
    let texto = `Frequência de Larmor: f = 42,58 MHz/T × ${tesla(cena.b0)} = ${mhz(f)}. ` +
      `B0 é ${formatoInteiro.format(vezesCampoTerra(cena.b0))} vezes o campo da Terra.`;
    if (cena.gradiente) {
      const f0 = frequenciaLarmor(campoNaPosicao(cena.b0, -1, true));
      const f1 = frequenciaLarmor(campoNaPosicao(cena.b0, 1, true));
      texto += ` Com o gradiente (±${formatoInteiro.format(GRADIENTE_RELATIVO * 100)}% no campo), de ${mhz(f0)} a ${mhz(f1)}, conforme a posição.`;
    }
    el.textContent = texto;
  }

  /** Prótons em ressonância com a frequência atual do pulso. */
  const ressonantes = () =>
    cena.b0Ligado ? protons.filter((p) => emRessonancia(cena.fPulso, frequenciaDoProton(p, cena))) : [];

  function atualizarIndicador() {
    const el = saida('indicador');
    const n = ressonantes().length;
    const sim = n > 0;
    el.classList.toggle('sim', sim);
    if (!sim) el.textContent = 'Fora de ressonância';
    else if (cena.gradiente && n < protons.length) el.textContent = 'Em ressonância ✔ (só a faixa destacada)';
    else el.textContent = 'Em ressonância ✔';
  }

  // ---- Desenho ----
  function redimensionar() {
    const caixa = canvas.parentElement.getBoundingClientRect();
    largura = Math.max(1, Math.floor(caixa.width));
    altura = Math.max(1, Math.floor(caixa.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redesenhar();
  }

  /** Posição (px) de cada próton dentro da fatia. */
  function posicoes(fatia) {
    const colunas = Math.max(...protons.map((p) => p.coluna)) + 1;
    const linhas = Math.max(...protons.map((p) => p.linha)) + 1;
    const sx = fatia.w / colunas;
    // com o gradiente, a escala de cores ocupa a parte de baixo da fatia
    const reserva = cena.gradiente && cena.b0Ligado ? 20 : 0;
    const sy = (fatia.h - 14 - reserva) / linhas;
    const L = Math.max(8, Math.min(sx * 0.34, sy * 0.42));
    // em telas baixas, menos "bagunça" vertical para os prótons não se encostarem
    const bagunca = Math.min(1, sy / 60);
    return {
      L,
      lista: protons.map((p) => ({
        p,
        x: fatia.x + sx * (p.coluna + 0.5 + p.tremor.x),
        y: fatia.y + 14 + sy * (p.linha + 0.5 + p.tremor.y * bagunca),
      })),
    };
  }

  let layout = null;
  function redesenhar() {
    if (desmontado || largura === 0) return;
    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(0, 0, largura, altura);
    layout = calcularLayout(largura, altura);
    const { tunel, fatia } = desenharAparelho(ctx, layout.aparelho, {
      b0Ligado: cena.b0Ligado,
      gradiente: cena.gradiente,
      textoB0: tesla(cena.b0),
    });
    desenharFatia(ctx, fatia, cena.doisTecidos);
    const { L, lista } = posicoes(fatia);
    const mostrarPulso = config.controles.includes('pulso') && cena.b0Ligado;
    const naFaixa = new Set(mostrarPulso && cena.gradiente ? ressonantes() : []);
    for (const { p, x, y } of lista) {
      desenharProton(ctx, x, y, L, p.alfa, p.fase, {
        cone: cena.b0Ligado,
        halo: cena.gradiente && cena.b0Ligado ? corDaFrequencia(p.xi) : null,
        destaque: naFaixa.has(p),
        opacidade: naFaixa.size && !naFaixa.has(p) ? 0.55 : 1,
      });
    }
    if (cena.pulso) {
      const comp = Math.min(40, (fatia.y - tunel.y) + fatia.h / 3);
      desenharB1(ctx, (tunel.x + fatia.x) / 2, fatia.y + fatia.h / 2, comp, cena.fasePulso);
    }
    if (cena.gradiente && cena.b0Ligado) desenharEscalaGradiente(fatia);
    desenharSinal();
  }

  /** Legenda das cores do gradiente, embaixo da fatia. */
  function desenharEscalaGradiente(fatia) {
    const f0 = frequenciaLarmor(campoNaPosicao(cena.b0, -1, true));
    const f1 = frequenciaLarmor(campoNaPosicao(cena.b0, 1, true));
    const y = fatia.y + fatia.h - 4;
    ctx.save();
    const g = ctx.createLinearGradient(fatia.x, 0, fatia.x + fatia.w, 0);
    g.addColorStop(0, corDaFrequencia(-1, 0.9));
    g.addColorStop(0.5, corDaFrequencia(0, 0.9));
    g.addColorStop(1, corDaFrequencia(1, 0.9));
    ctx.fillStyle = g;
    ctx.fillRect(fatia.x + 8, y - 4, fatia.w - 16, 4);
    ctx.font = 'bold 10px Nunito, system-ui, sans-serif';
    ctx.fillStyle = '#37474f';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    ctx.fillText(mhz(f0), fatia.x + 8, y - 5);
    ctx.textAlign = 'right';
    ctx.fillText(mhz(f1), fatia.x + fatia.w - 8, y - 5);
    ctx.restore();
  }

  function desenharSinal() {
    const ultimo = amostras.at(-1);
    desenharBobinaReceptora(ctx, layout.bobina, layout.paisagem, ultimo ? ultimo.sinal : 0);
    const g = layout.grafico;
    const t1 = Math.max(JANELA_S, tempo);
    const pontos = (chave) => amostras.map((a) => ({ x: a.t, y: a[chave] }));
    const series = cena.doisTecidos
      ? [
          { nome: 'tecido A', cor: '#ef6c00', pontos: pontos('a') },
          { nome: 'tecido B', cor: '#1f4e8c', pontos: pontos('b') },
        ]
      : [{ nome: 'sinal', cor: '#1d1d1d', pontos: pontos('sinal') }];
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
    ctx.fillStyle = '#37474f';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('Sinal na bobina × tempo', 2, 0);
    ctx.translate(0, 16);
    ctx.beginPath();
    ctx.rect(0, 0, g.w, g.h - 16);
    ctx.clip();
    desenharGrafico(ctx, {
      largura: g.w,
      altura: g.h - 16,
      series,
      // gráfico estreito (celular deitado): rótulo curto, sem cobrir o "sinal"
      rotuloX: g.w < 230 ? 't (s)' : 't (s, em câmera lenta)',
      rotuloY: 'sinal',
      zeroY: false,
      faixaX: { min: t1 - JANELA_S, max: t1 },
      faixaY: { min: -1.1, max: 1.1 },
      vazio: 'Ligue B0 para ver o sinal.',
    });
    ctx.restore();
  }

  // ---- Animação ----
  function precisaAnimar() {
    return cena.b0Ligado || cena.pulso;
  }

  function iniciarAnimacao() {
    if (animando || desmontado || document.hidden || !precisaAnimar()) return;
    animando = true;
    ultimoQuadro = performance.now();
    requestAnimationFrame(quadro);
  }

  function quadro(agora) {
    if (desmontado) return;
    const dt = Math.min(0.05, Math.max(0, (agora - ultimoQuadro) / 1000));
    ultimoQuadro = agora;
    passo(dt);
    redesenhar();
    if (precisaAnimar() && !document.hidden) requestAnimationFrame(quadro);
    else animando = false;
  }

  function passo(dt) {
    // passos pequenos para a animação ficar estável
    const n = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < n; i++) avancar(protons, cena, dt / n);
    if (cena.pulso) {
      pulsoRestante -= dt;
      if (pulsoRestante <= 0) {
        cena.pulso = false;
        atualizarPainel();
      }
    }
    if (!cena.b0Ligado) return;
    tempo += dt;
    amostras.push({
      t: tempo,
      sinal: sinalDaBobina(protons),
      a: sinalDaBobina(protons, (p) => p.tecido === 'A'),
      b: sinalDaBobina(protons, (p) => p.tecido === 'B'),
    });
    while (amostras.length && amostras[0].t < tempo - JANELA_S - 1) amostras.shift();
  }

  // ---- Controles ----
  function mudarFrequencia(f) {
    cena.fPulso = Math.max(PULSO.min, Math.min(PULSO.max, arredondar(f)));
    entradaPulso.value = String(cena.fPulso);
    saida('f-pulso').textContent = mhz(cena.fPulso);
    atualizarIndicador();
    redesenhar();
  }

  function emitirPulso() {
    if (!cena.b0Ligado || cena.pulso) return;
    cena.pulso = true;
    cena.fasePulso = 0;
    pulsoRestante = DURACAO_PULSO;
    atualizarPainel();
    iniciarAnimacao();
  }

  function recomecar() {
    cena.pulso = false;
    pulsoRestante = 0;
    if (cena.b0Ligado) equilibrar(protons);
    else desalinhar(protons);
    tempo = 0;
    amostras = [];
    atualizarPainel();
    redesenhar();
    iniciarAnimacao();
  }

  let focoAntesDaInfo = null;
  function abrirInfo() {
    if (janelaInfo.open) return;
    focoAntesDaInfo = document.activeElement;
    if (janelaInfo.showModal) janelaInfo.showModal();
    else janelaInfo.setAttribute('open', '');
  }
  function fecharInfo() {
    if (!janelaInfo.open) return;
    if (janelaInfo.close) janelaInfo.close();
    else {
      janelaInfo.removeAttribute('open');
      aoFecharInfo();
    }
  }
  function aoFecharInfo() {
    focoAntesDaInfo?.focus?.({ preventScroll: true });
    focoAntesDaInfo = null;
  }

  function aoClicar(ev) {
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) {
      if (ev.target === janelaInfo) fecharInfo(); // toque no fundo escurecido
      return;
    }
    const acao = botao.dataset.acao;
    if (acao === 'modo-aula') mudarModo('aula');
    else if (acao === 'modo-livre') mudarModo('livre');
    else if (acao === 'anterior') irParaEtapa(etapa - 1);
    else if (acao === 'proxima') irParaEtapa(etapa + 1);
    else if (acao === 'ligar-b0') {
      cena.b0Ligado = !cena.b0Ligado;
      cena.pulso = false;
      // sem campo, os prótons voltam a apontar ao acaso
      if (!cena.b0Ligado) desalinhar(protons);
      atualizarPainel();
      redesenhar();
    } else if (acao === 'gradiente') {
      cena.gradiente = !cena.gradiente;
      atualizarPainel();
      redesenhar();
    } else if (acao === 'menos') mudarFrequencia(cena.fPulso - PULSO.ajuste);
    else if (acao === 'mais') mudarFrequencia(cena.fPulso + PULSO.ajuste);
    else if (acao === 'sintonizar') mudarFrequencia(fLarmor());
    else if (acao === 'pulso') emitirPulso();
    else if (acao === 'recomecar') recomecar();
    else if (acao === 'info') abrirInfo();
    else if (acao === 'fechar-info') fecharInfo();
    iniciarAnimacao();
  }

  function aoMudarB0() {
    cena.b0 = Number(entradaB0.value);
    saida('b0').textContent = tesla(cena.b0);
    atualizarCalculo();
    atualizarIndicador();
    redesenhar();
  }

  function aoMudarPulso() {
    mudarFrequencia(Number(entradaPulso.value));
  }

  /** Com o gradiente, tocar num próton escolhe a frequência dele. */
  function aoTocarCanvas(ev) {
    if (!cena.gradiente || !cena.b0Ligado || !config.controles.includes('pulso') || !layout) return;
    const r = canvas.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    const { fatia } = geometriaAparelho(layout.aparelho);
    const { L, lista } = posicoes(fatia);
    let melhor = null;
    let menor = 2.2 * L;
    for (const q of lista) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < menor) {
        menor = d;
        melhor = q.p;
      }
    }
    if (melhor) mudarFrequencia(frequenciaDoProton(melhor, cena));
  }

  function aoMudarVisibilidade() {
    if (!document.hidden) iniciarAnimacao();
  }

  raiz.addEventListener('click', aoClicar);
  entradaB0.addEventListener('input', aoMudarB0);
  entradaPulso.addEventListener('input', aoMudarPulso);
  canvas.addEventListener('pointerdown', aoTocarCanvas);
  janelaInfo.addEventListener('close', aoFecharInfo);
  document.addEventListener('visibilitychange', aoMudarVisibilidade);
  const desligarAlca = ligarAlcaPainel(raiz.querySelector('.rm-corpo'));
  const observador = new ResizeObserver(() => redimensionar());
  observador.observe(canvas.parentElement);

  irParaEtapa(0);
  redimensionar();
  iniciarAnimacao();
  const pararFontes = aoCarregarFontes(() => redesenhar());

  return () => {
    desmontado = true;
    desligarAlca();
    pararFontes();
    observador.disconnect();
    fecharInfo();
    raiz.removeEventListener('click', aoClicar);
    document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  };
}
