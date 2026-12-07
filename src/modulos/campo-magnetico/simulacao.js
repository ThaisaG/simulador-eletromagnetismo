/**
 * Módulo Campo Magnético: vários ímãs (barra, ferradura e disco) e fontes
 * de corrente (fio, espira e solenoide) que podem ser arrastados, girados e
 * ajustados; grade de bússolas; sensor de campo em µT; linhas de campo;
 * campo da Terra; régua em centímetros.
 *
 * O desenho só acontece quando algo muda (não há animação contínua), para
 * economizar bateria em celulares simples.
 */
import { campoTerra, campoTotal, modulo, teslaParaMicrotesla } from './fisica.js';
import { TIPOS } from './imas.js';
import {
  CORRENTE,
  ESPIRA,
  FIO,
  SOLENOIDE,
  TIPOS_CORRENTE,
  voltasPorMetro,
} from './correntes.js';
import {
  alcanceDaFonte,
  criarFonte,
  dentroDaFonte,
  ehCorrente,
  montarFontes,
  nomeDaFonte,
  podeGirar,
  raioDaFonte,
  sobreAFonte,
} from './fontes.js';
import { calcularLinhas } from './linhas.js';
import { emRepouso, passoAgulha, precisaAvisoSemTerra } from './agulha.js';
import { comprimentoRegua } from './regua.js';
import {
  CORES,
  REGUA_PX,
  desenharAlca,
  desenharAvisoBussola,
  desenharBussola,
  desenharBussolaAvulsa,
  desenharCorrente,
  desenharEtiqueta,
  desenharIma,
  desenharLinhas,
  desenharNorte,
  desenharRegua,
  desenharSensor,
} from './desenho.js';

/** Largura (em metros) da menor dimensão visível da tela. */
const LARGURA_VISIVEL = 0.3;
/** Distância entre bússolas, em pixels de tela. */
const ESPACO_BUSSOLAS = 46;
/** Número máximo de ímãs e fontes de corrente, juntos
 *  (para não pesar em celulares simples). */
export const MAX_IMAS = 6;
/** Número máximo de bússolas avulsas. */
export const MAX_BUSSOLAS = 5;
/** Raio (px) da bússola avulsa, maior que as da grade. */
const RAIO_BUSSOLA = 30;
/** Campo abaixo deste valor (T) é considerado zero nas bússolas. */
const CAMPO_DESPREZIVEL = 1e-10;
/** Se o cálculo das linhas demorar mais que isto (ms), elas só são
 *  recalculadas ao soltar o ímã, e não durante o arrasto. */
const TEMPO_MAX_LINHAS = 40;

const formatoMicrotesla = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const formatoInteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const formatoForca = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const MEDIDAS_CORRENTES = { FIO, ESPIRA, SOLENOIDE };

const formatoMilitesla = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formata um valor de campo (em µT) no padrão brasileiro.
 *  A partir de 1000 µT, mostra em militesla (1 mT = 1000 µT). */
export function formatarMicrotesla(uT) {
  if (uT >= 999.5) return `${formatoMilitesla.format(uT / 1000)} mT`;
  const f = uT >= 100 ? formatoInteiro : formatoMicrotesla;
  return `${f.format(uT)} µT`;
}

const ICONE_BUSSOLA = '<span class="icone-bussola" aria-hidden="true"></span>';

const ICONES = {
  barra: '<span class="icone-ima barra" aria-hidden="true"></span>',
  ferradura: '<span class="icone-ima ferradura" aria-hidden="true"></span>',
  disco: '<span class="icone-ima disco" aria-hidden="true"></span>',
  fio: '<span class="icone-corrente fio" aria-hidden="true"></span>',
  espira: '<span class="icone-corrente espira" aria-hidden="true"></span>',
  solenoide: '<span class="icone-corrente solenoide" aria-hidden="true"></span>',
};

/** Botões "Adicionar" de uma lista de tipos. */
const botoesDeTipos = (tipos) =>
  Object.entries(tipos)
    .map(
      ([tipo, t]) => `<button type="button" class="botao secundario pequeno" data-acao="adicionar" data-tipo="${tipo}"
        aria-label="Adicionar ${t.nomeCompleto.toLowerCase()}">${ICONES[tipo]}<span class="longo">${t.nome}</span></button>`,
    )
    .join('');

export function montarCampoMagnetico(raiz) {
  raiz.innerHTML = `
    <section class="simulacao" aria-labelledby="titulo-sim">
      <header class="barra-topo">
        <a class="voltar" href="#/">← Início</a>
        <h1 id="titulo-sim">Campo Magnético</h1>
      </header>
      <p class="dica">
        Toque num <strong>ímã</strong>, numa <strong>corrente</strong> ou numa
        <strong>bússola</strong> para ver os controles e arraste para mover. A
        <strong>bolinha</strong> gira; o <strong>sensor</strong> verde mede o campo.
      </p>
      <div class="area-canvas">
        <canvas tabindex="0"
          aria-label="Área da simulação com ímãs, correntes, bússolas e um sensor de campo magnético. Com o teclado: setas movem o objeto selecionado, Q e E giram, Delete remove."></canvas>
        <div class="painel-ima" hidden role="group" aria-labelledby="nome-ima">
          <div class="painel-topo">
            <strong id="nome-ima">Ímã</strong>
            <div class="painel-botoes">
              <button type="button" class="botao pequeno" data-para="girar" data-acao="girar-esq" aria-label="Girar para a esquerda">↺</button>
              <button type="button" class="botao pequeno" data-para="girar" data-acao="girar-dir" aria-label="Girar para a direita">↻</button>
              <button type="button" class="botao pequeno" data-para="corrente" data-acao="inverter" aria-label="Inverter o sentido da corrente">⇄<span class="longo"> Inverter</span></button>
              <button type="button" class="botao pequeno perigo" data-acao="remover" aria-label="Remover"><span class="longo">Remover</span><span class="curto" aria-hidden="true">🗑</span></button>
              <button type="button" class="fechar" data-acao="desselecionar" aria-label="Fechar os controles">✕</button>
            </div>
          </div>
          <label class="controle-deslizante" data-para="ima">
            <span>Força</span>
            <input type="range" min="0.2" max="3" step="0.1" value="1" data-acao="forca-ima">
            <output data-saida="forca-ima">1,0 A·m²</output>
          </label>
          <label class="controle-deslizante" data-para="corrente">
            <span>Corrente</span>
            <input type="range" min="${CORRENTE.min}" max="${CORRENTE.max}" step="${CORRENTE.passo}" value="${CORRENTE.padrao}" data-acao="corrente">
            <output data-saida="corrente">5,0 A</output>
          </label>
          <label class="controle-deslizante" data-para="voltas">
            <span>Voltas</span>
            <input type="range" min="1" max="20" step="1" value="5" data-acao="voltas">
            <output data-saida="voltas">5</output>
          </label>
          <p class="nota-painel" data-para="solenoide" data-saida="por-metro"></p>
        </div>
      </div>
      <div class="controles">
        <div class="grupo-adicionar" role="group" aria-label="Adicionar ímã, corrente ou bússola">
          <span class="rotulo-grupo">Adicionar:</span>
          ${botoesDeTipos(TIPOS)}
          ${botoesDeTipos(TIPOS_CORRENTE)}
          <button type="button" class="botao secundario pequeno" data-acao="adicionar-bussola"
            aria-label="Adicionar bússola">${ICONE_BUSSOLA}<span class="longo">Bússola</span></button>
        </div>
        <button type="button" class="botao" data-acao="grade" aria-pressed="true"></button>
        <button type="button" class="botao" data-acao="linhas" aria-pressed="false"></button>
        <button type="button" class="botao" data-acao="terra" aria-pressed="false"></button>
        <button type="button" class="botao" data-acao="regua" aria-pressed="false"></button>
        <button type="button" class="botao secundario" data-acao="reiniciar">Reiniciar</button>
        <label class="controle-deslizante controle-terra desligado">
          <span>Terra</span>
          <input type="range" min="10" max="65" step="1" value="25" data-acao="intensidade-terra">
          <output data-saida="terra">25 µT</output>
        </label>
        <p class="leitura">Sensor: <strong data-saida="sensor">—</strong></p>
      </div>
    </section>
  `;

  const $ = (sel) => raiz.querySelector(sel);
  const canvas = $('canvas');
  let ctx = canvas.getContext('2d'); // troca para a camada fixa ao desenhá-la
  const painelIma = $('.painel-ima');
  const nomeIma = $('#nome-ima');
  const entradaForca = $('[data-acao="forca-ima"]');
  const saidaForca = $('[data-saida="forca-ima"]');
  const entradaCorrente = $('[data-acao="corrente"]');
  const saidaCorrente = $('[data-saida="corrente"]');
  const entradaVoltas = $('[data-acao="voltas"]');
  const saidaVoltas = $('[data-saida="voltas"]');
  const saidaPorMetro = $('[data-saida="por-metro"]');
  const controlesDoPainel = raiz.querySelectorAll('.painel-ima [data-para]');
  const botaoLinhas = $('[data-acao="linhas"]');
  const botaoGrade = $('[data-acao="grade"]');
  const botaoAdicionarBussola = $('[data-acao="adicionar-bussola"]');
  const botaoTerra = $('[data-acao="terra"]');
  const controleTerra = $('.controle-terra');
  const entradaTerra = $('[data-acao="intensidade-terra"]');
  const saidaTerra = $('[data-saida="terra"]');
  const botaoRegua = $('[data-acao="regua"]');
  const botoesAdicionar = raiz.querySelectorAll('[data-acao="adicionar"]');
  const saidaSensor = $('[data-saida="sensor"]');

  // ---- Estado (posições em metros, origem no centro do canvas) ----
  const estadoInicial = () => ({
    imas: [criarFonte('barra', 0, 0, 0)], // ímãs e fontes de corrente
    bussolas: [], // bússolas avulsas: { id, x, y, angulo, velocidade }
    selecao: null, // { tipo: 'ima' | 'bussola', id }
    mostrarGrade: true,
    sensor: { x: 0.07, y: 0.05 },
    mostrarLinhas: false,
    terra: { ligado: false, microtesla: 25 },
    regua: { visivel: false, x: -0.1, y: 0.09, angulo: 0 },
  });
  let estado = estadoInicial();

  let largura = 0; // pixels CSS
  let altura = 0;
  let escala = 1; // pixels por metro
  let desenhoPendente = false;
  let arrasto = null;
  let fontes = null; // dipolos + campo uniforme (cache)
  let linhas = null; // linhas de campo em metros (cache)
  let tempoLinhas = 0; // ms gastos no último cálculo das linhas
  let animando = false; // há agulhas de bússola em movimento?
  // Camada fixa: tudo o que não muda enquanto só as agulhas se mexem
  // (fundo, linhas, grade, ímãs, régua). É redesenhada só quando algo muda.
  const camadaFixa = document.createElement('canvas');
  const ctxFixo = camadaFixa.getContext('2d');
  let camadaValida = false;
  let desmontado = false; // saiu da página: a animação para
  let ultimoQuadro = 0;
  let proximoIdBussola = 1;
  // quem pede menos movimento no sistema vê a agulha já alinhada, sem oscilar
  const reduzirMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // ---- Conversões de coordenadas ----
  const paraTela = (x, y) => ({ x: largura / 2 + x * escala, y: altura / 2 + y * escala });
  const paraMundoTela = (px, py) => ({ x: (px - largura / 2) / escala, y: (py - altura / 2) / escala });
  const vista = () => ({
    x0: -largura / 2 / escala,
    x1: largura / 2 / escala,
    y0: -altura / 2 / escala,
    y1: altura / 2 / escala,
  });

  /** Ímã selecionado (ou null). */
  const selecionado = () =>
    estado.selecao?.tipo === 'ima' ? estado.imas.find((i) => i.id === estado.selecao.id) ?? null : null;
  /** Bússola avulsa selecionada (ou null). */
  const bussolaSelecionada = () =>
    estado.selecao?.tipo === 'bussola'
      ? estado.bussolas.find((b) => b.id === estado.selecao.id) ?? null
      : null;

  /** Algo nos ímãs ou na Terra mudou: o campo precisa ser recalculado. */
  function campoMudou() {
    fontes = null;
    linhas = null;
  }

  function obterFontes() {
    fontes ??= montarFontes(
      estado.imas,
      estado.terra.ligado ? campoTerra(estado.terra.microtesla) : null,
    );
    return fontes;
  }

  const campoEm = (x, y) => campoTotal(obterFontes(), x, y);
  /** Ímã ou fio (condutor) que contém o ponto, ou undefined. */
  const fonteEm = (x, y, folga = 0) => estado.imas.find((i) => dentroDaFonte(i, x, y, folga));
  const dentroDeAlgumIma = (x, y, folga = 0) => fonteEm(x, y, folga) !== undefined;

  /** Posição (px) da alça de girar de um ímã. */
  function alcaIma(ima) {
    const c = paraTela(ima.x, ima.y);
    const d = alcanceDaFonte(ima) * escala + 26;
    return { x: c.x + d * Math.cos(ima.angulo), y: c.y + d * Math.sin(ima.angulo) };
  }

  // ---- Régua ----
  const comprimentoCm = () => comprimentoRegua(Math.min(largura, altura) / escala);

  /** Coordenadas (px) de um ponto da tela no referencial da régua. */
  function localRegua(px, py) {
    const z = paraTela(estado.regua.x, estado.regua.y);
    const c = Math.cos(estado.regua.angulo);
    const s = Math.sin(estado.regua.angulo);
    const dx = px - z.x;
    const dy = py - z.y;
    return { u: dx * c + dy * s, v: -dx * s + dy * c };
  }

  function alcaRegua() {
    const z = paraTela(estado.regua.x, estado.regua.y);
    const u = comprimentoCm() * (escala / 100) + REGUA_PX.folga + 18 + 24;
    const v = REGUA_PX.altura / 2;
    const c = Math.cos(estado.regua.angulo);
    const s = Math.sin(estado.regua.angulo);
    return {
      ponta: { x: z.x + (u - 24) * c - v * s, y: z.y + (u - 24) * s + v * c },
      alca: { x: z.x + u * c - v * s, y: z.y + u * s + v * c },
    };
  }

  function sobreRegua(px, py) {
    if (!estado.regua.visivel) return false;
    const { u, v } = localRegua(px, py);
    const L = comprimentoCm() * (escala / 100);
    return u >= -REGUA_PX.folga && u <= L + REGUA_PX.folga + 18 && v >= 0 && v <= REGUA_PX.altura;
  }

  /** Mantém ímãs, bússolas, sensor e régua dentro da área visível. */
  function limitarPosicoes() {
    const mx = largura / 2 / escala;
    const my = altura / 2 / escala;
    for (const obj of [...estado.imas, estado.sensor, estado.regua]) {
      obj.x = Math.max(-mx, Math.min(mx, obj.x));
      obj.y = Math.max(-my, Math.min(my, obj.y));
    }
    // a bússola avulsa fica inteira à vista
    const r = RAIO_BUSSOLA / escala;
    for (const b of estado.bussolas) {
      b.x = Math.max(-mx + r, Math.min(mx - r, b.x));
      b.y = Math.max(-my + r, Math.min(my - r, b.y));
    }
  }

  // ---- Desenho ----
  function pedirDesenho() {
    camadaValida = false; // algo mudou por ação do usuário
    if (desenhoPendente || animando) return; // a animação já vai redesenhar
    desenhoPendente = true;
    requestAnimationFrame(() => {
      desenhoPendente = false;
      desenhar();
    });
  }

  function desenhar() {
    if (!camadaValida) {
      desenharCamadaFixa();
      camadaValida = true;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(camadaFixa, 0, 0);
    ctx.restore();
    desenharBussolasAvulsas();
    desenharLeituraSensor();
    if (!animando && estado.bussolas.some((b) => !emRepouso(b, campoEm(b.x, b.y)))) {
      iniciarAnimacao();
    }
  }

  /** Desenha na camada fixa (as funções de desenho usam `ctx`). */
  function desenharCamadaFixa() {
    const principal = ctx;
    ctx = ctxFixo;
    try {
      desenharFixos();
    } finally {
      ctx = principal;
    }
  }

  function desenharFixos() {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, largura, altura);

    if (estado.mostrarLinhas) {
      const adiar = arrasto?.mudaCampo && tempoLinhas > TEMPO_MAX_LINHAS;
      if (!linhas && !adiar) {
        const t0 = performance.now();
        const terra = estado.terra.ligado ? campoTerra(estado.terra.microtesla) : null;
        linhas = calcularLinhas(estado.imas, montarFontes(estado.imas, terra, true), vista(), escala);
        tempoLinhas = performance.now() - t0;
      }
      if (linhas) desenharLinhas(ctx, linhas.map((l) => l.map((p) => paraTela(p.x, p.y))));
    }

    if (estado.mostrarGrade) desenharBussolas();
    const sel = selecionado();
    for (const ima of estado.imas) {
      const centro = paraTela(ima.x, ima.y);
      if (ehCorrente(ima.tipo)) desenharCorrente(ctx, ima, centro, escala, ima === sel, MEDIDAS_CORRENTES);
      else desenharIma(ctx, ima, centro, escala, ima === sel);
    }
    if (sel && podeGirar(sel)) {
      const c = paraTela(sel.x, sel.y);
      const d = alcanceDaFonte(sel) * escala;
      desenharAlca(ctx, { x: c.x + d * Math.cos(sel.angulo), y: c.y + d * Math.sin(sel.angulo) }, alcaIma(sel));
    }
    if (estado.regua.visivel) {
      const z = paraTela(estado.regua.x, estado.regua.y);
      desenharRegua(ctx, z, estado.regua.angulo, comprimentoCm(), escala);
      const { ponta, alca } = alcaRegua();
      desenharAlca(ctx, ponta, alca);
    }
    if (estado.terra.ligado) {
      // no canto de cima; se o painel do ímã cobrir esse canto, logo abaixo dele
      let y = 40;
      if (!painelIma.hidden) {
        const painel = painelIma.getBoundingClientRect();
        const area = canvas.getBoundingClientRect();
        if (painel.right - area.left > largura - 72) y = painel.bottom - area.top + 42;
      }
      desenharNorte(ctx, largura - 34, y);
    }
  }

  function desenharBussolasAvulsas() {
    const sel = bussolaSelecionada();
    for (const b of estado.bussolas) {
      const p = paraTela(b.x, b.y);
      desenharBussolaAvulsa(ctx, p, RAIO_BUSSOLA, b.angulo, b === sel);
      if (precisaAvisoSemTerra(campoEm(b.x, b.y), estado.terra.ligado)) {
        desenharAvisoBussola(ctx, p, RAIO_BUSSOLA, largura, altura, [
          'Sem o campo da Terra, a agulha',
          'não teria para onde apontar.',
        ]);
      }
    }
  }

  // ---- Animação das agulhas (só roda enquanto alguma agulha se mexe) ----
  function iniciarAnimacao() {
    animando = true;
    ultimoQuadro = performance.now();
    requestAnimationFrame(quadroAnimacao);
  }

  function quadroAnimacao(agora) {
    if (desmontado) return;
    // limita o passo, por exemplo ao voltar de outra aba do navegador
    const dt = Math.min(0.05, Math.max(0, (agora - ultimoQuadro) / 1000));
    ultimoQuadro = agora;
    let algumaSeMexe = false;
    for (const b of estado.bussolas) {
      const campo = campoEm(b.x, b.y);
      if (reduzirMovimento) {
        if (campo.bx || campo.by) b.angulo = Math.atan2(campo.by, campo.bx);
        b.velocidade = 0;
      } else {
        passoAgulha(b, campo, dt);
      }
      if (!emRepouso(b, campo)) algumaSeMexe = true;
    }
    animando = false;
    desenhar();
    if (algumaSeMexe && !animando) {
      animando = true;
      requestAnimationFrame(quadroAnimacao);
    }
  }

  function desenharBussolas() {
    const colunas = Math.floor(largura / ESPACO_BUSSOLAS);
    const filas = Math.floor(altura / ESPACO_BUSSOLAS);
    const x0 = (largura - (colunas - 1) * ESPACO_BUSSOLAS) / 2;
    const y0 = (altura - (filas - 1) * ESPACO_BUSSOLAS) / 2;
    const raio = ESPACO_BUSSOLAS * 0.36;
    const folga = raio / escala;
    for (let i = 0; i < colunas; i++) {
      for (let j = 0; j < filas; j++) {
        const px = x0 + i * ESPACO_BUSSOLAS;
        const py = y0 + j * ESPACO_BUSSOLAS;
        const p = paraMundoTela(px, py);
        if (dentroDeAlgumIma(p.x, p.y, folga)) continue;
        const b = campoEm(p.x, p.y);
        const ang = modulo(b) > CAMPO_DESPREZIVEL ? Math.atan2(b.by, b.bx) : null;
        desenharBussola(ctx, px, py, raio, ang, estado.mostrarLinhas);
      }
    }
  }

  function desenharLeituraSensor() {
    const { sensor } = estado;
    const p = paraTela(sensor.x, sensor.y);
    const fonte = fonteEm(sensor.x, sensor.y);
    const dentro = fonte !== undefined;
    const b = campoEm(sensor.x, sensor.y);
    const uT = teslaParaMicrotesla(modulo(b));
    const valor = !dentro
      ? formatarMicrotesla(uT)
      : ehCorrente(fonte.tipo)
        ? 'dentro do fio'
        : 'dentro do ímã';
    saidaSensor.textContent = valor;
    const ang = !dentro && modulo(b) > CAMPO_DESPREZIVEL ? Math.atan2(b.by, b.bx) : null;
    desenharSensor(ctx, p, ang);

    const texto = dentro ? valor : `B = ${valor}`;
    ctx.save();
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(texto).width + 16;
    const { ex, ey } = posicaoEtiqueta(p, w, 28);
    desenharEtiqueta(ctx, texto, ex, ey, w, CORES.sensor);
    ctx.restore();
  }

  /** Posição da etiqueta do sensor: cabe na tela e não cobre ímãs. */
  function posicaoEtiqueta(p, w, h) {
    const caixas = estado.imas.map((ima) => {
      const c = paraTela(ima.x, ima.y);
      const r = raioDaFonte(ima) * escala + 8;
      return { x0: c.x - r, x1: c.x + r, y0: c.y - r, y1: c.y + r };
    });
    const candidatos = [
      { ex: p.x + 22, ey: p.y - 34 },
      { ex: p.x + 22, ey: p.y + 20 },
      { ex: p.x - 22 - w, ey: p.y - 34 },
      { ex: p.x - 22 - w, ey: p.y + 20 },
    ];
    const cabe = (q) => q.ex >= 4 && q.ex + w <= largura - 4 && q.ey >= 4 && q.ey + h <= altura - 4;
    const livre = (q) =>
      caixas.every((c) => q.ex > c.x1 || q.ex + w < c.x0 || q.ey > c.y1 || q.ey + h < c.y0);
    return candidatos.find((q) => cabe(q) && livre(q)) ?? candidatos.find(cabe) ?? candidatos[0];
  }

  // ---- Tamanho do canvas ----
  function redimensionar() {
    const caixa = canvas.parentElement.getBoundingClientRect();
    largura = Math.max(1, Math.floor(caixa.width));
    altura = Math.max(1, Math.floor(caixa.height));
    // limita a densidade de pixels para não pesar em celulares simples
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    camadaFixa.width = canvas.width;
    camadaFixa.height = canvas.height;
    ctxFixo.setTransform(dpr, 0, 0, dpr, 0, 0);
    camadaValida = false;
    escala = Math.min(largura, altura) / LARGURA_VISIVEL;
    limitarPosicoes();
    campoMudou();
    desenhar();
  }

  // ---- Ímãs: adicionar, selecionar, remover ----
  /**
   * Procura um lugar livre perto do centro para um objeto de raio r (m).
   * Se a tela estiver cheia, escolhe o lugar menos ocupado.
   */
  function lugarLivre(r) {
    const v = vista();
    // deixa livre a faixa de cima, onde aparece o painel do ímã selecionado
    const topo = v.y0 + (altura > 320 ? 100 : 0) / escala;
    let melhor = { x: 0, y: 0 };
    let maiorFolga = -Infinity;
    for (let k = 0; k < 400; k++) {
      const ang = k * 2.4;
      const dist = 0.018 * Math.sqrt(k);
      const x = dist * Math.cos(ang);
      const y = dist * Math.sin(ang);
      if (x - r < v.x0 || x + r > v.x1 || y - r < topo || y + r > v.y1) continue;
      // folga: quanto sobra até encostar no objeto mais próximo (m)
      let folga = Math.hypot(estado.sensor.x - x, estado.sensor.y - y) - (r + 0.025);
      for (const o of estado.imas) {
        folga = Math.min(folga, Math.hypot(o.x - x, o.y - y) - (raioDaFonte(o) + r + 0.01));
      }
      for (const o of estado.bussolas) {
        folga = Math.min(folga, Math.hypot(o.x - x, o.y - y) - (2 * RAIO_BUSSOLA + 6) / escala);
      }
      if (folga > 0) return { x, y };
      if (folga > maiorFolga) {
        maiorFolga = folga;
        melhor = { x, y };
      }
    }
    return melhor;
  }

  function adicionarIma(tipo) {
    if (estado.imas.length >= MAX_IMAS) return;
    const { x, y } = lugarLivre(raioDaFonte(criarFonte(tipo)));
    const ima = criarFonte(tipo, x, y, 0);
    estado.imas.push(ima);
    selecionar({ tipo: 'ima', id: ima.id });
    campoMudou();
    atualizarControles();
  }

  function adicionarBussola() {
    if (estado.bussolas.length >= MAX_BUSSOLAS) return;
    const { x, y } = lugarLivre((RAIO_BUSSOLA + 4) / escala);
    // a agulha começa apontando para a direita (leste) e depois se alinha
    const b = { id: proximoIdBussola++, x, y, angulo: 0, velocidade: 0 };
    estado.bussolas.push(b);
    selecionar({ tipo: 'bussola', id: b.id });
    atualizarControles();
  }

  function removerSelecionado() {
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    if (ima) {
      estado.imas = estado.imas.filter((i) => i !== ima);
      campoMudou();
    } else if (bussola) {
      estado.bussolas = estado.bussolas.filter((b) => b !== bussola);
    } else return;
    selecionar(null);
    atualizarControles();
    canvas.focus();
  }

  /** Seleciona um ímã ou uma bússola ({ tipo, id }) ou nada (null). */
  function selecionar(selecao) {
    estado.selecao = selecao;
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    painelIma.hidden = !ima && !bussola;
    // mostra só os controles que valem para o objeto selecionado
    const corrente = ima && ehCorrente(ima.tipo);
    const vale = {
      girar: !!ima && podeGirar(ima),
      ima: !!ima && !corrente,
      corrente,
      voltas: corrente && ima.tipo !== 'fio',
      solenoide: corrente && ima.tipo === 'solenoide',
    };
    for (const el of controlesDoPainel) el.hidden = !vale[el.dataset.para];
    pedirDesenho();
    if (ima) {
      const iguais = estado.imas.filter((i) => i.tipo === ima.tipo);
      const numero = iguais.length > 1 ? ` ${iguais.indexOf(ima) + 1}` : '';
      nomeIma.textContent = `${nomeDaFonte(ima)}${numero}`;
      if (corrente) {
        const v = TIPOS_CORRENTE[ima.tipo].voltas;
        if (v) {
          entradaVoltas.min = String(v.min);
          entradaVoltas.max = String(v.max);
          entradaVoltas.value = String(ima.voltas);
        }
        entradaCorrente.value = String(ima.corrente);
        mostrarValoresCorrente(ima);
      } else {
        entradaForca.value = String(ima.momento);
        saidaForca.textContent = `${formatoForca.format(ima.momento)} A·m²`;
      }
    } else if (bussola) {
      const numero = estado.bussolas.length > 1 ? ` ${estado.bussolas.indexOf(bussola) + 1}` : '';
      nomeIma.textContent = `Bússola${numero}`;
    }
  }

  /** Textos dos controles de uma fonte de corrente. */
  function mostrarValoresCorrente(obj) {
    saidaCorrente.textContent = `${formatoForca.format(obj.corrente)} A`;
    saidaVoltas.textContent = String(obj.voltas);
    if (obj.tipo === 'solenoide') {
      saidaPorMetro.textContent = `${SOLENOIDE.comprimento * 100} cm de comprimento: n = ${formatoInteiro.format(voltasPorMetro(obj))} voltas por metro`;
    }
    if (obj.tipo === 'fio') {
      nomeIma.textContent = `${nomeIma.textContent.replace(/ [⊙⊗]$/, '')} ${obj.sentido > 0 ? '⊙' : '⊗'}`;
      nomeIma.title = obj.sentido > 0 ? 'Corrente saindo da tela' : 'Corrente entrando na tela';
    } else {
      nomeIma.removeAttribute('title');
    }
  }

  function girar(sentido) {
    const sel = selecionado();
    if (!sel || !podeGirar(sel)) return;
    const passo = Math.PI / 12; // 15°
    sel.angulo = Math.round(sel.angulo / passo + sentido) * passo;
    campoMudou();
    pedirDesenho();
  }

  // ---- Interação por toque e mouse (Pointer Events) ----
  function posicaoPonteiro(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  /** O que está sob o ponteiro, em ordem de prioridade. */
  function alvoEm(p, alcance) {
    const m = paraMundoTela(p.x, p.y);
    const s = paraTela(estado.sensor.x, estado.sensor.y);
    if (Math.hypot(p.x - s.x, p.y - s.y) <= alcance) return { tipo: 'sensor' };
    for (let i = estado.bussolas.length - 1; i >= 0; i--) {
      const b = estado.bussolas[i];
      const c = paraTela(b.x, b.y);
      if (Math.hypot(p.x - c.x, p.y - c.y) <= RAIO_BUSSOLA + 4) return { tipo: 'bussola', bussola: b };
    }
    const sel = selecionado();
    if (sel && podeGirar(sel)) {
      const a = alcaIma(sel);
      if (Math.hypot(p.x - a.x, p.y - a.y) <= alcance) return { tipo: 'girar-ima', ima: sel };
    }
    if (estado.regua.visivel) {
      const { alca } = alcaRegua();
      if (Math.hypot(p.x - alca.x, p.y - alca.y) <= alcance) return { tipo: 'girar-regua' };
      if (sobreRegua(p.x, p.y)) return { tipo: 'regua' };
    }
    // o ímã desenhado por último fica por cima
    for (let i = estado.imas.length - 1; i >= 0; i--) {
      const ima = estado.imas[i];
      if (sobreAFonte(ima, m.x, m.y, 8 / escala)) return { tipo: 'ima', ima };
    }
    return null;
  }

  function aoPressionar(ev) {
    const p = posicaoPonteiro(ev);
    const m = paraMundoTela(p.x, p.y);
    const alvo = alvoEm(p, ev.pointerType === 'touch' ? 28 : 18);
    if (!alvo) {
      if (estado.selecao !== null) {
        selecionar(null);
        pedirDesenho();
      }
      return;
    }
    arrasto = { ...alvo, id: ev.pointerId };
    if (alvo.tipo === 'sensor') {
      arrasto.dx = estado.sensor.x - m.x;
      arrasto.dy = estado.sensor.y - m.y;
    } else if (alvo.tipo === 'bussola') {
      selecionar({ tipo: 'bussola', id: alvo.bussola.id });
      arrasto.dx = alvo.bussola.x - m.x;
      arrasto.dy = alvo.bussola.y - m.y;
    } else if (alvo.tipo === 'ima') {
      selecionar({ tipo: 'ima', id: alvo.ima.id });
      arrasto.dx = alvo.ima.x - m.x;
      arrasto.dy = alvo.ima.y - m.y;
      arrasto.mudaCampo = true;
    } else if (alvo.tipo === 'girar-ima') {
      arrasto.mudaCampo = true;
    } else if (alvo.tipo === 'regua') {
      arrasto.dx = estado.regua.x - m.x;
      arrasto.dy = estado.regua.y - m.y;
    }
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add('arrastando');
    ev.preventDefault();
    pedirDesenho();
  }

  /** Ângulo com "ímã" nos múltiplos de 45°, para posições exatas. */
  function anguloComEncaixe(ang) {
    const passo = Math.PI / 4;
    const proximo = Math.round(ang / passo) * passo;
    return Math.abs(ang - proximo) < 0.06 ? proximo : ang;
  }

  function aoMover(ev) {
    if (!arrasto) {
      atualizarCursor(ev);
      return;
    }
    if (ev.pointerId !== arrasto.id) return;
    const p = posicaoPonteiro(ev);
    const m = paraMundoTela(p.x, p.y);
    if (arrasto.tipo === 'sensor') {
      estado.sensor.x = m.x + arrasto.dx;
      estado.sensor.y = m.y + arrasto.dy;
    } else if (arrasto.tipo === 'bussola') {
      arrasto.bussola.x = m.x + arrasto.dx;
      arrasto.bussola.y = m.y + arrasto.dy;
    } else if (arrasto.tipo === 'ima') {
      arrasto.ima.x = m.x + arrasto.dx;
      arrasto.ima.y = m.y + arrasto.dy;
      campoMudou();
    } else if (arrasto.tipo === 'girar-ima') {
      const ima = arrasto.ima;
      ima.angulo = anguloComEncaixe(Math.atan2(m.y - ima.y, m.x - ima.x));
      campoMudou();
    } else if (arrasto.tipo === 'regua') {
      estado.regua.x = m.x + arrasto.dx;
      estado.regua.y = m.y + arrasto.dy;
    } else if (arrasto.tipo === 'girar-regua') {
      estado.regua.angulo = anguloComEncaixe(
        Math.atan2(m.y - estado.regua.y, m.x - estado.regua.x),
      );
    }
    limitarPosicoes();
    pedirDesenho();
  }

  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    arrasto = null;
    canvas.classList.remove('arrastando');
    pedirDesenho(); // recalcula as linhas, se foram adiadas
  }

  function atualizarCursor(ev) {
    if (ev.pointerType !== 'mouse') return;
    canvas.classList.toggle('arrastavel', alvoEm(posicaoPonteiro(ev), 18) !== null);
  }

  function aoTeclar(ev) {
    const sel = selecionado();
    const objeto = sel ?? bussolaSelecionada(); // ímã ou bússola selecionada
    const passo = 0.005; // 5 mm
    const mapa = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] };
    if (ev.key === 'Escape') {
      selecionar(null);
    } else if (!objeto && mapa[ev.key]) {
      // sem nada selecionado, as setas escolhem o primeiro ímã
      if (!estado.imas.length) return;
      selecionar({ tipo: 'ima', id: estado.imas[0].id });
    } else if (objeto && mapa[ev.key]) {
      objeto.x += mapa[ev.key][0];
      objeto.y += mapa[ev.key][1];
      if (sel) campoMudou();
    } else if (sel && (ev.key === 'q' || ev.key === 'Q')) {
      girar(-1);
    } else if (sel && (ev.key === 'e' || ev.key === 'E')) {
      girar(1);
    } else if (objeto && (ev.key === 'Delete' || ev.key === 'Backspace')) {
      removerSelecionado();
    } else {
      return;
    }
    ev.preventDefault();
    limitarPosicoes();
    pedirDesenho();
  }

  // ---- Botões e controles ----
  function atualizarControles() {
    const { mostrarLinhas, mostrarGrade, terra, regua } = estado;
    // texto completo em telas largas; nome curto (com ✓ quando ligado) no celular
    const rotulo = (ligado, longo, curto) =>
      `<span class="longo">${longo}</span><span class="curto">${ligado ? '✓ ' : ''}${curto}</span>`;
    botaoGrade.setAttribute('aria-pressed', String(mostrarGrade));
    botaoGrade.innerHTML = rotulo(
      mostrarGrade,
      `${mostrarGrade ? 'Esconder' : 'Mostrar'} grade de bússolas`,
      'Grade',
    );
    botaoLinhas.setAttribute('aria-pressed', String(mostrarLinhas));
    botaoLinhas.innerHTML = rotulo(
      mostrarLinhas,
      `${mostrarLinhas ? 'Esconder' : 'Mostrar'} linhas de campo`,
      'Linhas',
    );
    botaoTerra.setAttribute('aria-pressed', String(terra.ligado));
    botaoTerra.innerHTML = rotulo(
      terra.ligado,
      `${terra.ligado ? 'Desligar' : 'Ligar'} campo da Terra`,
      'Terra',
    );
    // a classe "desligado" esconde o controle sem mudar a altura da barra
    // (no computador), para a área da simulação não mudar de tamanho
    controleTerra.classList.toggle('desligado', !terra.ligado);
    entradaTerra.disabled = !terra.ligado;
    entradaTerra.value = String(terra.microtesla);
    saidaTerra.textContent = `${terra.microtesla} µT`;
    botaoRegua.setAttribute('aria-pressed', String(regua.visivel));
    botaoRegua.innerHTML = rotulo(
      regua.visivel,
      `${regua.visivel ? 'Esconder' : 'Mostrar'} régua`,
      'Régua',
    );
    const cheio = estado.imas.length >= MAX_IMAS;
    for (const b of botoesAdicionar) {
      b.disabled = cheio;
      b.title = cheio ? `Máximo de ${MAX_IMAS} ímãs e correntes, juntos. Remova um para adicionar outro.` : '';
    }
    const cheioB = estado.bussolas.length >= MAX_BUSSOLAS;
    botaoAdicionarBussola.disabled = cheioB;
    botaoAdicionarBussola.title = cheioB
      ? `Máximo de ${MAX_BUSSOLAS} bússolas. Remova uma para adicionar outra.`
      : '';
  }

  function aoClicar(ev) {
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) return;
    const acao = botao.dataset.acao;
    if (acao === 'adicionar') adicionarIma(botao.dataset.tipo);
    else if (acao === 'adicionar-bussola') adicionarBussola();
    else if (acao === 'grade') estado.mostrarGrade = !estado.mostrarGrade;
    else if (acao === 'linhas') estado.mostrarLinhas = !estado.mostrarLinhas;
    else if (acao === 'terra') {
      estado.terra.ligado = !estado.terra.ligado;
      campoMudou();
    } else if (acao === 'regua') {
      estado.regua.visivel = !estado.regua.visivel;
      if (estado.regua.visivel) {
        // coloca a régua na parte de baixo da tela, inteira à vista
        const v = vista();
        const comp = comprimentoCm() / 100;
        estado.regua.angulo = 0;
        estado.regua.x = -comp / 2;
        estado.regua.y = v.y1 - (REGUA_PX.altura + 14) / escala;
      }
    } else if (acao === 'girar-esq') girar(-1);
    else if (acao === 'girar-dir') girar(1);
    else if (acao === 'inverter') inverterCorrente();
    else if (acao === 'remover') removerSelecionado();
    else if (acao === 'desselecionar') selecionar(null);
    else if (acao === 'reiniciar') {
      estado = estadoInicial();
      selecionar(null);
      campoMudou();
    } else return;
    atualizarControles();
    pedirDesenho();
  }

  function aoMudarForca() {
    const sel = selecionado();
    if (!sel) return;
    sel.momento = Number(entradaForca.value);
    saidaForca.textContent = `${formatoForca.format(sel.momento)} A·m²`;
    campoMudou();
    pedirDesenho();
  }

  function inverterCorrente() {
    const sel = selecionado();
    if (!sel || !ehCorrente(sel.tipo)) return;
    sel.sentido = -sel.sentido;
    mostrarValoresCorrente(sel);
    campoMudou();
  }

  function aoMudarCorrente() {
    const sel = selecionado();
    if (!sel || !ehCorrente(sel.tipo)) return;
    sel.corrente = Number(entradaCorrente.value);
    mostrarValoresCorrente(sel);
    campoMudou();
    pedirDesenho();
  }

  function aoMudarVoltas() {
    const sel = selecionado();
    if (!sel || !ehCorrente(sel.tipo) || sel.tipo === 'fio') return;
    sel.voltas = Number(entradaVoltas.value);
    mostrarValoresCorrente(sel);
    campoMudou();
    pedirDesenho();
  }

  function aoMudarTerra() {
    estado.terra.microtesla = Number(entradaTerra.value);
    saidaTerra.textContent = `${estado.terra.microtesla} µT`;
    campoMudou();
    pedirDesenho();
  }

  raiz.addEventListener('click', aoClicar);
  canvas.addEventListener('pointerdown', aoPressionar);
  canvas.addEventListener('pointermove', aoMover);
  canvas.addEventListener('pointerup', aoSoltar);
  canvas.addEventListener('pointercancel', aoSoltar);
  canvas.addEventListener('keydown', aoTeclar);
  entradaForca.addEventListener('input', aoMudarForca);
  entradaTerra.addEventListener('input', aoMudarTerra);
  entradaCorrente.addEventListener('input', aoMudarCorrente);
  entradaVoltas.addEventListener('input', aoMudarVoltas);

  atualizarControles();
  const observador = new ResizeObserver(() => redimensionar());
  observador.observe(canvas.parentElement);
  redimensionar();

  // função de limpeza, chamada ao sair da página
  return () => {
    desmontado = true;
    observador.disconnect();
    raiz.removeEventListener('click', aoClicar);
  };
}
