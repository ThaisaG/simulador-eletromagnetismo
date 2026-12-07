/**
 * Módulo Campo Magnético: vários ímãs (barra, ferradura e disco) e fontes
 * de corrente (fio, espira e solenoide) que podem ser arrastados, girados e
 * ajustados; grade de bússolas; bússolas avulsas; linhas de campo; campo da
 * Terra; régua em centímetros; e celulares virtuais que medem o campo como
 * o magnetômetro do aplicativo phyphox (gráficos B × tempo e B × distância,
 * exportar e importar CSV).
 *
 * O desenho só acontece quando algo muda (não há animação contínua), para
 * economizar bateria em celulares simples.
 */
import { campoTerra, campoTotal, modulo } from './fisica.js';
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
import { leituraDoCelular, lerCsv, medirAoLongoDaLinha } from './medidas.js';
import { criarPainelGrafico } from './painel-grafico.js';
import {
  CELULAR_PX,
  CORES,
  REGUA_PX,
  desenharAlca,
  desenharAvisoBussola,
  desenharBussola,
  desenharBussolaAvulsa,
  desenharCaixaTexto,
  desenharCelular,
  desenharCorrente,
  desenharIma,
  desenharLinhaMedida,
  desenharLinhas,
  desenharNorte,
  desenharRegua,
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
/** Número máximo de celulares virtuais. */
export const MAX_CELULARES = 4;
/** Raio (px) da bússola avulsa, maior que as da grade. */
const RAIO_BUSSOLA = 30;
/** Campo abaixo deste valor (T) é considerado zero nas bússolas. */
const CAMPO_DESPREZIVEL = 1e-10;
/** Se o cálculo das linhas demorar mais que isto (ms), elas só são
 *  recalculadas ao soltar o ímã, e não durante o arrasto. */
const TEMPO_MAX_LINHAS = 40;
/** Largura (px) da caixa com a leitura do celular. */
const LARGURA_LEITURA = 124;

const formatoMicrotesla = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const formatoInteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const formatoForca = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatoMilitesla = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MEDIDAS_CORRENTES = { FIO, ESPIRA, SOLENOIDE };

/** Formata um valor de campo (em µT) no padrão brasileiro.
 *  A partir de 1000 µT, mostra em militesla (1 mT = 1000 µT). */
export function formatarMicrotesla(uT) {
  if (Math.abs(uT) >= 999.5) return `${formatoMilitesla.format(uT / 1000)} mT`;
  const f = Math.abs(uT) >= 100 ? formatoInteiro : formatoMicrotesla;
  // −0 aparece como 0
  return `${f.format(uT).replace(/^-(0)$/, '$1')} µT`;
}

const ICONES = {
  barra: '<span class="icone-ima barra" aria-hidden="true"></span>',
  ferradura: '<span class="icone-ima ferradura" aria-hidden="true"></span>',
  disco: '<span class="icone-ima disco" aria-hidden="true"></span>',
  fio: '<span class="icone-corrente fio" aria-hidden="true"></span>',
  espira: '<span class="icone-corrente espira" aria-hidden="true"></span>',
  solenoide: '<span class="icone-corrente solenoide" aria-hidden="true"></span>',
  bussola: '<span class="icone-bussola" aria-hidden="true"></span>',
  celular: '<span class="icone-celular" aria-hidden="true"></span>',
};

/** Itens do menu Adicionar. */
const ITENS_ADICIONAR = [
  ...Object.entries(TIPOS).map(([tipo, t]) => ({ acao: 'adicionar', tipo, nome: t.nome, rotulo: t.nomeCompleto })),
  ...Object.entries(TIPOS_CORRENTE).map(([tipo, t]) => ({
    acao: 'adicionar',
    tipo,
    nome: t.nome,
    rotulo: t.nomeCompleto,
  })),
  { acao: 'adicionar-bussola', tipo: 'bussola', nome: 'Bússola', rotulo: 'Bússola' },
  { acao: 'adicionar-celular', tipo: 'celular', nome: 'Celular', rotulo: 'Celular (magnetômetro)' },
];

/** Botão de ligar/desligar dentro de um menu (aparece com uma caixinha ✓). */
const opcao = (acao, texto) =>
  `<button type="button" class="opcao-menu" data-acao="${acao}" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>${texto}</button>`;

export function montarCampoMagnetico(raiz) {
  raiz.innerHTML = `
    <section class="simulacao" aria-labelledby="titulo-sim">
      <header class="barra-topo">
        <a class="voltar" href="#/">← Início</a>
        <h1 id="titulo-sim">Campo Magnético</h1>
      </header>
      <p class="dica">
        Toque num objeto para ver os controles e arraste para mover. A
        <strong>bolinha</strong> gira; o <strong>celular</strong> mede o campo (Bx, By e |B|).
      </p>
      <div class="area-canvas">
        <canvas class="canvas-principal" tabindex="0"
          aria-label="Área da simulação com ímãs, correntes, bússolas e celulares que medem o campo magnético. Com o teclado: setas movem o objeto selecionado, Q e E giram, Delete remove."></canvas>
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
          <p class="nota-painel" data-para="celular">x: para a direita do celular · y: para o alto dele</p>
        </div>
        <div class="painel-grafico" hidden role="region" aria-label="Gráfico das medidas do celular">
          <div class="grafico-topo">
            <div class="grafico-abas" role="tablist" aria-label="Tipo de gráfico">
              <button type="button" role="tab" class="aba" data-acao="aba-tempo" aria-selected="true">B × tempo</button>
              <button type="button" role="tab" class="aba" data-acao="aba-distancia" aria-selected="false">B × distância</button>
            </div>
            <div class="grafico-botoes">
              <button type="button" class="botao pequeno secundario" data-acao="gravar" aria-label="Pausar a gravação">⏸</button>
              <button type="button" class="botao pequeno secundario" data-acao="zerar">Zerar</button>
              <button type="button" class="botao pequeno" data-acao="log" aria-pressed="false" title="Escala log × log">log</button>
              <button type="button" class="fechar" data-acao="fechar-grafico" aria-label="Fechar o gráfico">✕</button>
            </div>
          </div>
          <div class="grafico-area"><canvas></canvas></div>
          <p class="grafico-nota" data-saida="nota-grafico" aria-live="polite"></p>
        </div>
        <p class="aviso-ferramenta" hidden>Arraste na tela para traçar a linha de medida. <button type="button" class="botao pequeno secundario" data-acao="cancelar-linha">Cancelar</button></p>
      </div>
      <nav class="barra-menus" aria-label="Menus da simulação">
        <div class="menu">
          <button type="button" class="botao" data-menu="adicionar" aria-expanded="false" aria-controls="menu-adicionar">Adicionar <span aria-hidden="true">▾</span></button>
          <div class="menu-painel menu-grade" id="menu-adicionar" hidden>
            ${ITENS_ADICIONAR.map(
              (i) => `<button type="button" class="item-adicionar" data-acao="${i.acao}" data-tipo="${i.tipo}"
                aria-label="Adicionar ${i.rotulo.toLowerCase()}">${ICONES[i.tipo]}<span>${i.nome}</span></button>`,
            ).join('')}
          </div>
        </div>
        <div class="menu">
          <button type="button" class="botao" data-menu="visualizar" aria-expanded="false" aria-controls="menu-visualizar">Visualizar <span aria-hidden="true">▾</span></button>
          <div class="menu-painel" id="menu-visualizar" hidden>
            ${opcao('grade', 'Grade de bússolas')}
            ${opcao('linhas', 'Linhas de campo')}
            ${opcao('regua', 'Régua')}
            ${opcao('terra', 'Campo da Terra')}
            <label class="controle-deslizante controle-terra">
              <span>Intensidade</span>
              <input type="range" min="10" max="65" step="1" value="25" data-acao="intensidade-terra">
              <output data-saida="terra">25 µT</output>
            </label>
          </div>
        </div>
        <div class="menu">
          <button type="button" class="botao" data-menu="medir" aria-expanded="false" aria-controls="menu-medir">Medir <span aria-hidden="true">▾</span></button>
          <div class="menu-painel" id="menu-medir" hidden>
            ${opcao('grafico', 'Gráfico')}
            <button type="button" class="item-menu" data-acao="medir-linha">📏 Medir ao longo de uma linha</button>
            <button type="button" class="item-menu" data-acao="apagar-linha">Apagar a linha de medida</button>
            ${opcao('incluir-terra', 'Incluir o campo da Terra nas medidas')}
            <p class="nota-menu" data-saida="nota-terra">Ligue o campo da Terra em Visualizar.</p>
            <button type="button" class="item-menu" data-acao="exportar">⬇ Exportar CSV (gráfico aberto)</button>
            <button type="button" class="item-menu" data-acao="importar">⬆ Importar CSV (phyphox)</button>
            <button type="button" class="item-menu" data-acao="remover-importado">Remover dados importados</button>
            <input type="file" accept=".csv,.txt,text/csv,text/plain" data-acao="arquivo" hidden>
          </div>
        </div>
        <button type="button" class="botao secundario" data-acao="reiniciar" aria-label="Reiniciar"><span class="longo">Reiniciar</span><span class="curto" aria-hidden="true">⟲</span></button>
      </nav>
      <p class="leitura somente-leitor" data-saida="leitura"></p>
    </section>
  `;

  const $ = (sel) => raiz.querySelector(sel);
  const canvas = $('.canvas-principal');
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
  const entradaTerra = $('[data-acao="intensidade-terra"]');
  const saidaTerra = $('[data-saida="terra"]');
  const notaTerra = $('[data-saida="nota-terra"]');
  const entradaArquivo = $('[data-acao="arquivo"]');
  const avisoFerramenta = $('.aviso-ferramenta');
  const saidaLeitura = $('[data-saida="leitura"]');
  const botoesMenu = raiz.querySelectorAll('[data-menu]');
  const painelGrafico = $('.painel-grafico');
  let grafico = null; // painel do gráfico (criado mais abaixo)

  // ---- Estado (posições em metros, origem no centro do canvas) ----
  let proximoIdCelular = 1;
  let proximoIdBussola = 1;
  const estadoInicial = () => ({
    imas: [criarFonte('barra', 0, 0, 0)], // ímãs e fontes de corrente
    bussolas: [], // bússolas avulsas: { id, x, y, angulo, velocidade }
    celulares: [{ id: proximoIdCelular++, x: 0.07, y: 0.04, angulo: 0 }], // (x, y) = sensor
    selecao: null, // { tipo: 'ima' | 'bussola' | 'celular', id }
    mostrarGrade: true,
    mostrarLinhas: false,
    terra: { ligado: false, microtesla: 25 },
    regua: { visivel: false, x: -0.1, y: 0.09, angulo: 0 },
    incluirTerra: true, // o celular mede também o campo da Terra (se ligado)
    linhaMedida: null, // { a: {x, y}, b: {x, y} } em metros
  });
  let estado = estadoInicial();

  let largura = 0; // pixels CSS
  let altura = 0;
  let escala = 1; // pixels por metro
  let desenhoPendente = false;
  let arrasto = null;
  let fontes = null; // dipolos + campo uniforme (cache)
  let fontesMedida = null; // o que o celular mede (cache)
  let linhas = null; // linhas de campo em metros (cache)
  let tempoLinhas = 0; // ms gastos no último cálculo das linhas
  let animando = false; // há agulhas de bússola em movimento?
  let ferramentaLinha = false; // esperando o arraste que traça a linha de medida
  // Camada fixa: tudo o que não muda enquanto só as agulhas se mexem
  // (fundo, linhas, grade, ímãs, régua). É redesenhada só quando algo muda.
  const camadaFixa = document.createElement('canvas');
  const ctxFixo = camadaFixa.getContext('2d');
  let camadaValida = false;
  let desmontado = false; // saiu da página: a animação para
  let ultimoQuadro = 0;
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

  /** Objeto selecionado de um tipo (ou null). */
  const selecionadoDe = (tipo, lista) =>
    estado.selecao?.tipo === tipo ? lista.find((o) => o.id === estado.selecao.id) ?? null : null;
  /** Ímã ou fonte de corrente selecionada (ou null). */
  const selecionado = () => selecionadoDe('ima', estado.imas);
  const bussolaSelecionada = () => selecionadoDe('bussola', estado.bussolas);
  const celularSelecionado = () => selecionadoDe('celular', estado.celulares);
  const numeroCelular = (c) => estado.celulares.indexOf(c) + 1;

  /** Algo nos ímãs ou na Terra mudou: o campo precisa ser recalculado. */
  function campoMudou() {
    fontes = null;
    fontesMedida = null;
    linhas = null;
    grafico?.linhaMudou();
  }

  const terraAtual = () => (estado.terra.ligado ? campoTerra(estado.terra.microtesla) : null);

  function obterFontes() {
    fontes ??= montarFontes(estado.imas, terraAtual());
    return fontes;
  }

  /** O celular mede o campo dos ímãs e correntes e, se a opção estiver
   *  ligada, também o da Terra. */
  const terraNaMedida = () => (estado.incluirTerra ? terraAtual() : null);
  function obterFontesMedida() {
    fontesMedida ??= montarFontes(estado.imas, terraNaMedida());
    return fontesMedida;
  }

  const campoEm = (x, y) => campoTotal(obterFontes(), x, y);
  /** Ímã ou fio (condutor) que contém o ponto, ou undefined. */
  const fonteEm = (x, y, folga = 0) => estado.imas.find((i) => dentroDaFonte(i, x, y, folga));
  const dentroDeAlgumIma = (x, y, folga = 0) => fonteEm(x, y, folga) !== undefined;

  /** Leitura do celular (µT, eixos do aparelho), ou null dentro de um ímã. */
  function leituraDe(c) {
    if (dentroDeAlgumIma(c.x, c.y)) return null;
    return leituraDoCelular(campoTotal(obterFontesMedida(), c.x, c.y), c.angulo);
  }

  /** Posição (px) da alça de girar de um ímã. */
  function alcaIma(ima) {
    const c = paraTela(ima.x, ima.y);
    const d = alcanceDaFonte(ima) * escala + 26;
    return { x: c.x + d * Math.cos(ima.angulo), y: c.y + d * Math.sin(ima.angulo) };
  }

  // ---- Celular: geometria em pixels ----
  /** Vetor "para o alto do celular" na tela. */
  const altoDoCelular = (c) => ({ x: Math.sin(c.angulo), y: -Math.cos(c.angulo) });

  /** Ponto (px) da tela no referencial do celular (origem no sensor). */
  function localCelular(c, px, py) {
    const s = paraTela(c.x, c.y);
    const dx = px - s.x;
    const dy = py - s.y;
    const co = Math.cos(c.angulo);
    const si = Math.sin(c.angulo);
    return { u: dx * co + dy * si, v: -dx * si + dy * co };
  }

  function sobreCelular(c, px, py, folga = 4) {
    const { u, v } = localCelular(c, px, py);
    const { largura: w, altura: h, topo } = CELULAR_PX;
    return Math.abs(u) <= w / 2 + folga && v >= topo - folga && v <= topo + h + folga;
  }

  function alcaCelular(c) {
    const s = paraTela(c.x, c.y);
    const alto = altoDoCelular(c);
    const de = -CELULAR_PX.topo;
    return {
      ponta: { x: s.x + alto.x * de, y: s.y + alto.y * de },
      alca: { x: s.x + alto.x * (de + 26), y: s.y + alto.y * (de + 26) },
    };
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

  /** Mantém os objetos dentro da área visível. */
  function limitarPosicoes() {
    const mx = largura / 2 / escala;
    const my = altura / 2 / escala;
    const pontos = [...estado.imas, ...estado.celulares, estado.regua];
    if (estado.linhaMedida) pontos.push(estado.linhaMedida.a, estado.linhaMedida.b);
    for (const obj of pontos) {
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
    if (desmontado) return;
    if (!camadaValida) {
      desenharCamadaFixa();
      camadaValida = true;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(camadaFixa, 0, 0);
    ctx.restore();
    desenharBussolasAvulsas();
    desenharCelulares();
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
        linhas = calcularLinhas(estado.imas, montarFontes(estado.imas, terraAtual(), true), vista(), escala);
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
    if (estado.linhaMedida) {
      const { a, b } = estado.linhaMedida;
      desenharLinhaMedida(ctx, paraTela(a.x, a.y), paraTela(b.x, b.y), escala / 100);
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

  /** Celulares e as leituras deles (Bx, By e |B|). */
  function desenharCelulares() {
    const sel = celularSelecionado();
    const ocupadas = [];
    const textos = [];
    for (const c of estado.celulares) {
      const p = paraTela(c.x, c.y);
      const fonte = fonteEm(c.x, c.y);
      const l = fonte ? null : leituraDe(c);
      // direção do campo na tela, para a setinha na tela do celular
      const ang = l && l.b > 1e-4 ? Math.atan2(-l.by, l.bx) + c.angulo : null;
      desenharCelular(ctx, p, c.angulo, ang, numeroCelular(c), c === sel);
      if (c === sel) {
        const { ponta, alca } = alcaCelular(c);
        desenharAlca(ctx, ponta, alca);
      }
      const titulo = estado.celulares.length > 1 ? `Celular ${numeroCelular(c)}` : 'Celular';
      const linhasTexto = l
        ? [
            { rotulo: titulo, negrito: true, cor: '#37474f' },
            { rotulo: 'Bx', valor: formatarMicrotesla(l.bx), cor: '#c62828' },
            { rotulo: 'By', valor: formatarMicrotesla(l.by), cor: '#1f4e8c' },
            { rotulo: '|B|', valor: formatarMicrotesla(l.b), negrito: true },
          ]
        : [
            { rotulo: titulo, negrito: true, cor: '#37474f' },
            { rotulo: ehCorrente(fonte.tipo) ? 'dentro do fio' : 'dentro do ímã' },
          ];
      const h = linhasTexto.length * 17 + 8;
      const pos = posicaoEtiqueta(c, LARGURA_LEITURA, h, ocupadas);
      ocupadas.push({ x0: pos.ex, x1: pos.ex + LARGURA_LEITURA, y0: pos.ey, y1: pos.ey + h });
      desenharCaixaTexto(ctx, linhasTexto, pos.ex, pos.ey, LARGURA_LEITURA, '#37474f');
      textos.push(
        l
          ? `${titulo}: Bx ${formatarMicrotesla(l.bx)}, By ${formatarMicrotesla(l.by)}, |B| ${formatarMicrotesla(l.b)}.`
          : `${titulo}: ${linhasTexto[1].rotulo}.`,
      );
    }
    saidaLeitura.textContent = textos.join(' ');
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

  /** Posição da caixa de leitura do celular: cabe na tela e não cobre
   *  ímãs, o próprio celular nem as outras caixas. */
  function posicaoEtiqueta(c, w, h, ocupadas) {
    const p = paraTela(c.x, c.y);
    const caixas = estado.imas.map((ima) => {
      const q = paraTela(ima.x, ima.y);
      const r = raioDaFonte(ima) * escala + 8;
      return { x0: q.x - r, x1: q.x + r, y0: q.y - r, y1: q.y + r };
    });
    // o corpo do celular (girado): caixa que o envolve
    const { largura: cw, altura: ch, topo } = CELULAR_PX;
    const co = Math.cos(c.angulo);
    const si = Math.sin(c.angulo);
    const cantos = [[-cw / 2, topo], [cw / 2, topo], [-cw / 2, topo + ch], [cw / 2, topo + ch]].map(
      ([u, v]) => ({ x: p.x + u * co - v * si, y: p.y + u * si + v * co }),
    );
    const bx0 = Math.min(...cantos.map((q) => q.x)) - 6;
    const bx1 = Math.max(...cantos.map((q) => q.x)) + 6;
    const by0 = Math.min(...cantos.map((q) => q.y)) - 6;
    const by1 = Math.max(...cantos.map((q) => q.y)) + 6;
    caixas.push({ x0: bx0, x1: bx1, y0: by0, y1: by1 }, ...ocupadas);
    const candidatos = [
      { ex: bx1, ey: by0 },
      { ex: bx0 - w, ey: by0 },
      { ex: bx1, ey: by1 - h },
      { ex: bx0 - w, ey: by1 - h },
      { ex: (bx0 + bx1) / 2 - w / 2, ey: by1 },
      { ex: (bx0 + bx1) / 2 - w / 2, ey: by0 - h },
    ];
    const cabe = (q) => q.ex >= 4 && q.ex + w <= largura - 4 && q.ey >= 4 && q.ey + h <= altura - 4;
    const livre = (q) =>
      caixas.every((k) => q.ex >= k.x1 || q.ex + w <= k.x0 || q.ey >= k.y1 || q.ey + h <= k.y0);
    const escolhido = candidatos.find((q) => cabe(q) && livre(q)) ?? candidatos.find(cabe) ?? candidatos[0];
    return {
      ex: Math.max(4, Math.min(largura - w - 4, escolhido.ex)),
      ey: Math.max(4, Math.min(altura - h - 4, escolhido.ey)),
    };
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

  // ---- Adicionar, selecionar, remover ----
  /**
   * Procura um lugar livre perto do centro para um objeto de raio r (m).
   * Se a tela estiver cheia, escolhe o lugar menos ocupado.
   */
  function lugarLivre(r) {
    const v = vista();
    // deixa livre a faixa de cima, onde aparece o painel do objeto selecionado
    const topo = v.y0 + (altura > 320 ? 100 : 0) / escala;
    // e a de baixo, se o gráfico estiver aberto
    const baixo = v.y1 - (grafico?.visivel ? painelGrafico.offsetHeight : 0) / escala;
    const raioCelular = CELULAR_PX.altura / escala;
    let melhor = { x: 0, y: 0 };
    let maiorFolga = -Infinity;
    for (let k = 0; k < 400; k++) {
      const ang = k * 2.4;
      const dist = 0.018 * Math.sqrt(k);
      const x = dist * Math.cos(ang);
      const y = dist * Math.sin(ang);
      if (x - r < v.x0 || x + r > v.x1 || y - r < topo || y + r > baixo) continue;
      // folga: quanto sobra até encostar no objeto mais próximo (m)
      let folga = Infinity;
      for (const o of estado.celulares) {
        // o corpo do celular fica abaixo do sensor (com o celular em pé)
        folga = Math.min(folga, Math.hypot(o.x - x, o.y + raioCelular / 3 - y) - (r + raioCelular * 0.7));
      }
      for (const o of estado.imas) {
        folga = Math.min(folga, Math.hypot(o.x - x, o.y - y) - (raioDaFonte(o) + r + 0.01));
      }
      for (const o of estado.bussolas) {
        folga = Math.min(folga, Math.hypot(o.x - x, o.y - y) - (RAIO_BUSSOLA + 6) / escala - r);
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
  }

  function adicionarBussola() {
    if (estado.bussolas.length >= MAX_BUSSOLAS) return;
    const { x, y } = lugarLivre((RAIO_BUSSOLA + 4) / escala);
    // a agulha começa apontando para a direita (leste) e depois se alinha
    const b = { id: proximoIdBussola++, x, y, angulo: 0, velocidade: 0 };
    estado.bussolas.push(b);
    selecionar({ tipo: 'bussola', id: b.id });
  }

  function adicionarCelular() {
    if (estado.celulares.length >= MAX_CELULARES) return;
    const r = CELULAR_PX.altura / escala;
    const { x, y } = lugarLivre(r * 0.75);
    // o sensor fica no alto do aparelho: o corpo desce a partir dele
    const c = { id: proximoIdCelular++, x, y: y - r * 0.35, angulo: 0 };
    estado.celulares.push(c);
    selecionar({ tipo: 'celular', id: c.id });
    limitarPosicoes();
  }

  function removerSelecionado() {
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    const celular = celularSelecionado();
    if (ima) {
      estado.imas = estado.imas.filter((i) => i !== ima);
      campoMudou();
    } else if (bussola) {
      estado.bussolas = estado.bussolas.filter((b) => b !== bussola);
    } else if (celular) {
      estado.celulares = estado.celulares.filter((c) => c !== celular);
      grafico.celularRemovido(celular.id);
    } else return;
    selecionar(null);
    atualizarControles();
    canvas.focus();
  }

  /** Seleciona um objeto ({ tipo, id }) ou nada (null). */
  function selecionar(selecao) {
    estado.selecao = selecao;
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    const celular = celularSelecionado();
    painelIma.hidden = !ima && !bussola && !celular;
    // mostra só os controles que valem para o objeto selecionado
    const corrente = ima && ehCorrente(ima.tipo);
    const vale = {
      girar: (!!ima && podeGirar(ima)) || !!celular,
      ima: !!ima && !corrente,
      corrente,
      voltas: corrente && ima.tipo !== 'fio',
      solenoide: corrente && ima.tipo === 'solenoide',
      celular: !!celular,
    };
    for (const el of controlesDoPainel) el.hidden = !vale[el.dataset.para];
    pedirDesenho();
    grafico?.redesenhar(); // o gráfico mostra o celular selecionado
    nomeIma.removeAttribute('title');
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
    } else if (celular) {
      const numero = estado.celulares.length > 1 ? ` ${numeroCelular(celular)}` : '';
      nomeIma.textContent = `Celular${numero}`;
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
    const passo = Math.PI / 12; // 15°
    const sel = selecionado();
    const celular = celularSelecionado();
    if (sel && podeGirar(sel)) {
      sel.angulo = Math.round(sel.angulo / passo + sentido) * passo;
      campoMudou();
    } else if (celular) {
      celular.angulo = Math.round(celular.angulo / passo + sentido) * passo;
    } else return;
    pedirDesenho();
  }

  // ---- Linha de medida (B × distância) ----
  /** Centro de um ímã ou corrente perto do ponto, para encaixar a ponta da
   *  linha: medir a partir do centro mostra bem a lei B ∝ 1/r³. */
  function encaixarNoCentro(m, alcancePx = 16) {
    const p = paraTela(m.x, m.y);
    for (const o of estado.imas) {
      const c = paraTela(o.x, o.y);
      if (Math.hypot(c.x - p.x, c.y - p.y) <= alcancePx) return { x: o.x, y: o.y, encaixou: true };
    }
    return { x: m.x, y: m.y, encaixou: false };
  }

  function linhaMudou() {
    camadaValida = false;
    grafico.linhaMudou();
  }

  function medirLinha() {
    const l = estado.linhaMedida;
    if (!l) return null;
    return medirAoLongoDaLinha(estado.imas, l.a, l.b, { terra: terraNaMedida() });
  }

  function ativarFerramentaLinha(ativa) {
    ferramentaLinha = ativa;
    avisoFerramenta.hidden = !ativa;
    canvas.classList.toggle('mirando', ativa);
  }

  // ---- Interação por toque e mouse (Pointer Events) ----
  function posicaoPonteiro(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  /** O que está sob o ponteiro, em ordem de prioridade. */
  function alvoEm(p, alcance) {
    const m = paraMundoTela(p.x, p.y);
    const celSel = celularSelecionado();
    if (celSel) {
      const { alca } = alcaCelular(celSel);
      if (Math.hypot(p.x - alca.x, p.y - alca.y) <= alcance) return { tipo: 'girar-celular', celular: celSel };
    }
    for (let i = estado.celulares.length - 1; i >= 0; i--) {
      const c = estado.celulares[i];
      if (sobreCelular(c, p.x, p.y)) return { tipo: 'celular', celular: c };
    }
    if (estado.linhaMedida) {
      for (const ponta of ['b', 'a']) {
        const q = paraTela(estado.linhaMedida[ponta].x, estado.linhaMedida[ponta].y);
        if (Math.hypot(p.x - q.x, p.y - q.y) <= Math.max(alcance, 12)) return { tipo: 'ponta-linha', ponta };
      }
    }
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
    fecharMenus();
    const p = posicaoPonteiro(ev);
    const m = paraMundoTela(p.x, p.y);
    if (ferramentaLinha) {
      // começa uma linha de medida nova (a ponta A encaixa no centro de um ímã)
      const { x, y } = encaixarNoCentro(m);
      estado.linhaMedida = { a: { x, y }, b: { x, y } };
      arrasto = { tipo: 'linha-nova', id: ev.pointerId };
      ativarFerramentaLinha(false);
    } else {
      const alvo = alvoEm(p, ev.pointerType === 'touch' ? 28 : 18);
      if (!alvo) {
        if (estado.selecao !== null) selecionar(null);
        return;
      }
      arrasto = { ...alvo, id: ev.pointerId };
      const deslocar = (obj) => {
        arrasto.dx = obj.x - m.x;
        arrasto.dy = obj.y - m.y;
      };
      if (alvo.tipo === 'celular') {
        selecionar({ tipo: 'celular', id: alvo.celular.id });
        deslocar(alvo.celular);
      } else if (alvo.tipo === 'bussola') {
        selecionar({ tipo: 'bussola', id: alvo.bussola.id });
        deslocar(alvo.bussola);
      } else if (alvo.tipo === 'ima') {
        selecionar({ tipo: 'ima', id: alvo.ima.id });
        deslocar(alvo.ima);
        arrasto.mudaCampo = true;
      } else if (alvo.tipo === 'girar-ima') {
        arrasto.mudaCampo = true;
      } else if (alvo.tipo === 'regua') {
        deslocar(estado.regua);
      } else if (alvo.tipo === 'ponta-linha') {
        deslocar(estado.linhaMedida[alvo.ponta]);
      }
    }
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add('arrastando');
    ev.preventDefault(); // (isso impede o foco automático: focamos à mão)
    canvas.focus({ preventScroll: true }); // para as teclas valerem logo
    pedirDesenho();
  }

  /** Ângulo com "ímã" nos múltiplos de 45°, para posições exatas. */
  function anguloComEncaixe(ang) {
    const passo = Math.PI / 4;
    const proximo = Math.round(ang / passo) * passo;
    return Math.abs(ang - proximo) < 0.06 ? proximo : ang;
  }

  /** Ponta da linha de medida, com o ângulo encaixado nos múltiplos de 45°. */
  function pontaComEncaixe(de, m) {
    const d = Math.hypot(m.x - de.x, m.y - de.y);
    const ang = anguloComEncaixe(Math.atan2(m.y - de.y, m.x - de.x));
    return { x: de.x + d * Math.cos(ang), y: de.y + d * Math.sin(ang) };
  }

  function aoMover(ev) {
    if (!arrasto) {
      atualizarCursor(ev);
      return;
    }
    if (ev.pointerId !== arrasto.id) return;
    const p = posicaoPonteiro(ev);
    const m = paraMundoTela(p.x, p.y);
    const mover = (obj) => {
      obj.x = m.x + arrasto.dx;
      obj.y = m.y + arrasto.dy;
    };
    if (arrasto.tipo === 'celular') {
      mover(arrasto.celular);
    } else if (arrasto.tipo === 'girar-celular') {
      const c = arrasto.celular;
      const s = paraTela(c.x, c.y);
      // o alto do celular aponta para o ponteiro
      c.angulo = anguloComEncaixe(Math.atan2(p.x - s.x, -(p.y - s.y)));
    } else if (arrasto.tipo === 'bussola') {
      mover(arrasto.bussola);
    } else if (arrasto.tipo === 'ima') {
      mover(arrasto.ima);
      campoMudou();
    } else if (arrasto.tipo === 'girar-ima') {
      const ima = arrasto.ima;
      ima.angulo = anguloComEncaixe(Math.atan2(m.y - ima.y, m.x - ima.x));
      campoMudou();
    } else if (arrasto.tipo === 'regua') {
      mover(estado.regua);
    } else if (arrasto.tipo === 'girar-regua') {
      estado.regua.angulo = anguloComEncaixe(
        Math.atan2(m.y - estado.regua.y, m.x - estado.regua.x),
      );
    } else if (arrasto.tipo === 'linha-nova') {
      estado.linhaMedida.b = pontaComEncaixe(estado.linhaMedida.a, m);
      linhaMudou();
    } else if (arrasto.tipo === 'ponta-linha') {
      const l = estado.linhaMedida;
      const outra = arrasto.ponta === 'a' ? l.b : l.a;
      const alvo = encaixarNoCentro({ x: m.x + arrasto.dx, y: m.y + arrasto.dy });
      l[arrasto.ponta] = alvo.encaixou ? { x: alvo.x, y: alvo.y } : pontaComEncaixe(outra, alvo);
      linhaMudou();
    }
    limitarPosicoes();
    pedirDesenho();
  }

  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    if (arrasto.tipo === 'linha-nova') {
      const { a, b } = estado.linhaMedida;
      if (Math.hypot(b.x - a.x, b.y - a.y) < 0.01) {
        // linha curta demais (só um toque): desiste
        estado.linhaMedida = null;
      } else grafico.mostrar('distancia');
      linhaMudou();
      atualizarControles();
    }
    arrasto = null;
    canvas.classList.remove('arrastando');
    pedirDesenho(); // recalcula as linhas, se foram adiadas
  }

  function atualizarCursor(ev) {
    if (ev.pointerType !== 'mouse') return;
    canvas.classList.toggle('arrastavel', !ferramentaLinha && alvoEm(posicaoPonteiro(ev), 18) !== null);
  }

  function aoTeclar(ev) {
    const sel = selecionado();
    const objeto = sel ?? bussolaSelecionada() ?? celularSelecionado();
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
    } else if (objeto && (ev.key === 'q' || ev.key === 'Q')) {
      girar(-1);
    } else if (objeto && (ev.key === 'e' || ev.key === 'E')) {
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

  // ---- Menus ----
  function fecharMenus(exceto = null) {
    for (const b of botoesMenu) {
      if (b === exceto) continue;
      b.setAttribute('aria-expanded', 'false');
      $(`#${b.getAttribute('aria-controls')}`).hidden = true;
    }
  }

  function alternarMenu(botao) {
    const abrir = botao.getAttribute('aria-expanded') !== 'true';
    fecharMenus(botao);
    botao.setAttribute('aria-expanded', String(abrir));
    $(`#${botao.getAttribute('aria-controls')}`).hidden = !abrir;
    if (abrir) atualizarControles();
  }

  /** Fecha os menus ao tocar fora deles. */
  function aoTocarFora(ev) {
    if (!ev.target.closest?.('.menu')) fecharMenus();
  }

  // ---- Botões e controles ----
  function atualizarControles() {
    const { mostrarLinhas, mostrarGrade, terra, regua } = estado;
    const marcar = (acao, ligado) => $(`[data-acao="${acao}"]`).setAttribute('aria-pressed', String(ligado));
    marcar('grade', mostrarGrade);
    marcar('linhas', mostrarLinhas);
    marcar('terra', terra.ligado);
    marcar('regua', regua.visivel);
    marcar('grafico', grafico.visivel);
    marcar('incluir-terra', estado.incluirTerra && terra.ligado);
    $('[data-acao="incluir-terra"]').disabled = !terra.ligado;
    notaTerra.hidden = terra.ligado;
    entradaTerra.disabled = !terra.ligado;
    entradaTerra.value = String(terra.microtesla);
    saidaTerra.textContent = `${terra.microtesla} µT`;
    $('[data-acao="apagar-linha"]').hidden = !estado.linhaMedida;
    $('[data-acao="medir-linha"]').textContent = estado.linhaMedida
      ? '📏 Traçar outra linha de medida'
      : '📏 Medir ao longo de uma linha';
    $('[data-acao="remover-importado"]').hidden = !grafico.importado;
    const limites = [
      ['adicionar', estado.imas.length >= MAX_IMAS, `Máximo de ${MAX_IMAS} ímãs e correntes, juntos.`],
      ['adicionar-bussola', estado.bussolas.length >= MAX_BUSSOLAS, `Máximo de ${MAX_BUSSOLAS} bússolas.`],
      ['adicionar-celular', estado.celulares.length >= MAX_CELULARES, `Máximo de ${MAX_CELULARES} celulares.`],
    ];
    for (const [acao, cheio, texto] of limites) {
      for (const b of raiz.querySelectorAll(`[data-acao="${acao}"]`)) {
        b.disabled = cheio;
        b.title = cheio ? `${texto} Remova um para adicionar outro.` : '';
      }
    }
  }

  /** Baixa um arquivo de texto (funciona sem internet). */
  function baixar(nome, texto) {
    // o BOM no início faz o Excel reconhecer os acentos (UTF-8)
    const blob = new Blob(['﻿', texto], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportar() {
    if (!grafico.visivel) grafico.mostrar();
    const dados = grafico.exportar();
    if (!dados) {
      grafico.mostrarAviso(
        grafico.aba === 'tempo'
          ? 'Ainda não há medidas para exportar: deixe o gráfico gravando um pouco.'
          : 'Trace uma linha de medida antes de exportar.',
      );
      return;
    }
    baixar(dados.nome, dados.texto);
  }

  async function importar(arquivo) {
    try {
      const texto = await arquivo.text();
      grafico.importar(lerCsv(texto), arquivo.name);
    } catch (erro) {
      grafico.mostrar();
      grafico.mostrarAviso(`Não consegui ler o arquivo: ${erro.message}`);
    }
    atualizarControles();
  }

  function aoClicar(ev) {
    const botaoMenu = ev.target.closest('button[data-menu]');
    if (botaoMenu) {
      alternarMenu(botaoMenu);
      return;
    }
    const botao = ev.target.closest('button[data-acao]');
    // os botões do painel do gráfico são tratados por ele mesmo
    if (!botao || botao.closest('.painel-grafico')) return;
    const acao = botao.dataset.acao;
    const doMenuAdicionar = !!botao.closest('#menu-adicionar');
    if (acao === 'adicionar') adicionarIma(botao.dataset.tipo);
    else if (acao === 'adicionar-bussola') adicionarBussola();
    else if (acao === 'adicionar-celular') adicionarCelular();
    else if (acao === 'grade') estado.mostrarGrade = !estado.mostrarGrade;
    else if (acao === 'linhas') estado.mostrarLinhas = !estado.mostrarLinhas;
    else if (acao === 'terra') {
      estado.terra.ligado = !estado.terra.ligado;
      campoMudou();
    } else if (acao === 'incluir-terra') {
      estado.incluirTerra = !estado.incluirTerra;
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
    } else if (acao === 'grafico') {
      fecharMenus(); // o menu cobriria o gráfico
      if (grafico.visivel) grafico.esconder();
      else grafico.mostrar();
    } else if (acao === 'medir-linha') {
      fecharMenus();
      selecionar(null);
      ativarFerramentaLinha(true);
    } else if (acao === 'cancelar-linha') ativarFerramentaLinha(false);
    else if (acao === 'apagar-linha') {
      estado.linhaMedida = null;
      linhaMudou();
    } else if (acao === 'exportar') {
      fecharMenus();
      exportar();
    } else if (acao === 'importar') {
      fecharMenus();
      entradaArquivo.click();
    } else if (acao === 'remover-importado') grafico.removerImportado();
    else if (acao === 'girar-esq') girar(-1);
    else if (acao === 'girar-dir') girar(1);
    else if (acao === 'inverter') inverterCorrente();
    else if (acao === 'remover') removerSelecionado();
    else if (acao === 'desselecionar') selecionar(null);
    else if (acao === 'reiniciar') {
      fecharMenus();
      ativarFerramentaLinha(false);
      estado = estadoInicial();
      grafico.zerar();
      selecionar(null);
      campoMudou();
    } else return;
    // depois de escolher o que adicionar, o menu se fecha
    if (doMenuAdicionar) fecharMenus();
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

  function aoEscolherArquivo() {
    const arquivo = entradaArquivo.files?.[0];
    if (arquivo) importar(arquivo);
    entradaArquivo.value = '';
  }

  function aoTeclarNaPagina(ev) {
    if (ev.key === 'Escape') {
      fecharMenus();
      if (ferramentaLinha) ativarFerramentaLinha(false);
    }
  }

  // ---- Gráfico ----
  grafico = criarPainelGrafico(painelGrafico, {
    lerCelulares: () => estado.celulares.map((c) => ({ id: c.id, leitura: leituraDe(c) })),
    celularDoGrafico: () => {
      const c = celularSelecionado() ?? estado.celulares[0];
      if (!c) return null;
      return { id: c.id, nome: estado.celulares.length > 1 ? `Celular ${numeroCelular(c)}` : 'Celular' };
    },
    medirLinha,
    aoMudar: () => atualizarControles(),
  });

  raiz.addEventListener('click', aoClicar);
  document.addEventListener('pointerdown', aoTocarFora);
  document.addEventListener('keydown', aoTeclarNaPagina);
  canvas.addEventListener('pointerdown', aoPressionar);
  canvas.addEventListener('pointermove', aoMover);
  canvas.addEventListener('pointerup', aoSoltar);
  canvas.addEventListener('pointercancel', aoSoltar);
  canvas.addEventListener('keydown', aoTeclar);
  entradaForca.addEventListener('input', aoMudarForca);
  entradaTerra.addEventListener('input', aoMudarTerra);
  entradaCorrente.addEventListener('input', aoMudarCorrente);
  entradaVoltas.addEventListener('input', aoMudarVoltas);
  entradaArquivo.addEventListener('change', aoEscolherArquivo);

  atualizarControles();
  const observador = new ResizeObserver(() => redimensionar());
  observador.observe(canvas.parentElement);
  redimensionar();

  // função de limpeza, chamada ao sair da página
  return () => {
    desmontado = true;
    observador.disconnect();
    grafico.destruir();
    raiz.removeEventListener('click', aoClicar);
    document.removeEventListener('pointerdown', aoTocarFora);
    document.removeEventListener('keydown', aoTeclarNaPagina);
  };
}
