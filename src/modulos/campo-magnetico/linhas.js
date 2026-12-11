/**
 * Linhas de campo calculadas numericamente.
 *
 * Com vários ímãs e o campo da Terra não há fórmula pronta para as linhas,
 * então elas são "seguidas" passo a passo na direção do campo total
 * (método do ponto médio, ou Runge-Kutta de 2ª ordem).
 *
 * As linhas partem de pequenos círculos em volta dos ímãs (ou dos polos),
 * nos pontos por onde o campo passa, e são seguidas nos dois sentidos.
 * Nas correntes, partem de um segmento: o miolo da espira ou do solenoide,
 * ou um raio que sai do fio. Com o campo da Terra ligado, também partem
 * das bordas da tela.
 */
import { campoTotal } from './fisica.js';
import { dentroDaFonte, partidaDasLinhas, raioDaFonte } from './fontes.js';

/**
 * Segue uma linha de campo a partir de (x0, y0).
 *
 * @param {(x:number, y:number) => {bx:number, by:number}} campo
 * @param {number} x0
 * @param {number} y0
 * @param {1|-1} sentido +1 segue B; −1 segue −B
 * @param {object} opcoes
 * @param {number} opcoes.passo tamanho do passo (m)
 * @param {number} opcoes.maxPassos
 * @param {{x0:number,y0:number,x1:number,y1:number}} opcoes.limites
 * @param {(x:number, y:number) => boolean} [opcoes.parar] para dentro de ímãs
 * @returns {{pontos: Array<{x:number,y:number}>, fim: string}}
 *   fim: 'ima' (entrou num ímã), 'fora' (saiu da área), 'nulo' (campo zero),
 *        'fechada' (voltou ao início) ou 'passos' (atingiu o máximo)
 */
export function tracarLinha(campo, x0, y0, sentido, opcoes) {
  const { passo, maxPassos, limites, parar } = opcoes;
  const pontos = [{ x: x0, y: y0 }];
  let x = x0;
  let y = y0;
  let dxAnt = 0;
  let dyAnt = 0;
  let giro = 0; // quanto a direção da linha já girou (rad)

  const direcao = (px, py) => {
    const b = campo(px, py);
    const m = Math.hypot(b.bx, b.by);
    if (!(m > 1e-15)) return null;
    return { x: (sentido * b.bx) / m, y: (sentido * b.by) / m };
  };

  for (let i = 0; i < maxPassos; i++) {
    const d1 = direcao(x, y);
    if (!d1) return { pontos, fim: 'nulo' };
    // onde a linha faz uma curva fechada (perto de um fio), o passo diminui
    let h = passo;
    let d2;
    for (;;) {
      d2 = direcao(x + 0.5 * h * d1.x, y + 0.5 * h * d1.y);
      if (!d2) return { pontos, fim: 'nulo' };
      if (d1.x * d2.x + d1.y * d2.y > 0.995 || h < passo / 8) break;
      h /= 2;
    }
    // inversão brusca de sentido: estamos sobre um ponto de campo nulo
    if (i > 0 && d2.x * dxAnt + d2.y * dyAnt < -0.5) return { pontos, fim: 'nulo' };
    if (i > 0) giro += Math.atan2(dxAnt * d2.y - dyAnt * d2.x, dxAnt * d2.x + dyAnt * d2.y);
    dxAnt = d2.x;
    dyAnt = d2.y;
    x += h * d2.x;
    y += h * d2.y;
    pontos.push({ x, y });
    if (x < limites.x0 || x > limites.x1 || y < limites.y0 || y > limites.y1) {
      return { pontos, fim: 'fora' };
    }
    if (parar && parar(x, y)) return { pontos, fim: 'ima' };
    // voltou ao começo, ou já deu mais de uma volta inteira (em volta de
    // um fio): a linha se fecha
    if ((i > 20 && Math.hypot(x - x0, y - y0) < passo * 0.7) || Math.abs(giro) > 2.2 * Math.PI) {
      return { pontos, fim: 'fechada' };
    }
  }
  return { pontos, fim: 'passos' };
}

/** Função que diz se um ponto está dentro de algum ímã ou fio. */
export function criarDetectorDeImas(imas) {
  const lista = imas.map((ima) => ({ ima, r2: (raioDaFonte(ima) + 1e-3) ** 2 }));
  return (x, y) => {
    for (const { ima, r2 } of lista) {
      const dx = x - ima.x;
      const dy = y - ima.y;
      if (dx * dx + dy * dy <= r2 && dentroDaFonte(ima, x, y)) return true;
    }
    return false;
  };
}

/**
 * Escolhe `n` pontos de partida distribuídos de acordo com os pesos:
 * onde o peso é maior, as linhas ficam mais juntas.
 */
export function distribuirSementes(pontos, pesos, n) {
  const total = pesos.reduce((s, p) => s + p, 0);
  if (n <= 0 || !(total > 0)) return [];
  const sementes = [];
  let acumulado = 0;
  let k = 0;
  for (let j = 0; j < n; j++) {
    const alvo = ((j + 0.5) * total) / n;
    while (k < pontos.length - 1 && acumulado + pesos[k] < alvo) acumulado += pesos[k++];
    sementes.push(pontos[k]);
  }
  return sementes;
}

/** Quantas linhas saem de cada ímã, de acordo com a força dele. */
export function linhasPorIma(momento) {
  return Math.max(6, Math.min(26, Math.round(14 * Math.sqrt(momento))));
}

/**
 * Calcula todas as linhas de campo.
 *
 * @param {Array} imas ímãs e fontes de corrente
 * @param {object} fontes resultado de montarFontes()
 * @param {{x0:number,y0:number,x1:number,y1:number}} vista área visível (m)
 * @param {number} escala pixels por metro (define o tamanho do passo)
 * @param {{densidade?: number}} [extra] densidade < 1: menos linhas (celular)
 * @returns {Array<Array<{x:number,y:number}>>} linhas, no sentido de B
 */
export function calcularLinhas(imas, fontes, vista, escala, { densidade = 1 } = {}) {
  // pelo menos uma linha por polo ou segmento
  const quantas = (n) => Math.max(1, Math.round(n * densidade));
  const campo = (x, y) => campoTotal(fontes, x, y);
  const margemX = (vista.x1 - vista.x0) * 0.15;
  const margemY = (vista.y1 - vista.y0) * 0.15;
  const opcoes = {
    passo: 3 / escala,
    maxPassos: 2500,
    limites: {
      x0: vista.x0 - margemX,
      x1: vista.x1 + margemX,
      y0: vista.y0 - margemY,
      y1: vista.y1 + margemY,
    },
    parar: criarDetectorDeImas(imas),
  };
  const linhas = [];

  for (const ima of imas) {
    const { circulos, segmentos } = partidaDasLinhas(ima, vista, escala);
    if (circulos.length) {
      const n = quantas(linhasPorIma(ima.momento));
      for (const c of circulos) linhasPeloCirculo(c, n, campo, opcoes, linhas);
    }
    for (const s of segmentos) linhasPeloSegmento({ ...s, n: quantas(s.n) }, campo, opcoes, linhas);
  }

  // Campo uniforme (Terra): linhas que entram pelas bordas da tela
  const u = fontes.uniforme;
  const bu = u ? Math.hypot(u.bx, u.by) : 0;
  if (bu > 0) {
    const espacamento = 80 / escala / densidade;
    const borda = amostrarBorda(vista, 400);
    const fluxos = borda.map((a) => {
      const b = campo(a.x, a.y);
      return Math.max(0, b.bx * a.nx + b.by * a.ny) * a.l;
    });
    const total = fluxos.reduce((s, f) => s + f, 0);
    const n = Math.min(60, Math.round(total / (bu * espacamento)));
    for (const p of distribuirSementes(borda, fluxos, n)) {
      const { pontos, fim } = tracarLinha(campo, p.x, p.y, 1, opcoes);
      // linhas que terminam num polo Sul já vieram das sementes do ímã
      if (fim !== 'ima') linhas.push(pontos);
    }
  }
  return linhas;
}

/**
 * Linhas que passam por um círculo em volta de um ímã ou de um polo.
 * Os pontos de partida ficam onde o campo atravessa o círculo (mais juntos
 * onde o campo é mais forte), e cada linha é seguida nos dois sentidos:
 * para trás até o polo Norte e para a frente até um polo Sul ou a borda.
 * Só as linhas que se afastam do ímã aparecem (nada de laços minúsculos).
 *
 * @param {{x:number,y:number,r:number,saindo:boolean,entrando:boolean}} circulo
 *   saindo: desenha as linhas que saem do círculo;
 *   entrando: desenha as que entram, mas só se vierem de fora da tela
 *   (as outras já foram desenhadas a partir de algum polo Norte).
 */
function linhasPeloCirculo(circulo, n, campo, opcoes, linhas) {
  const K = 180;
  const amostras = [];
  for (let i = 0; i < K; i++) {
    const t = (2 * Math.PI * (i + 0.5)) / K;
    const nx = Math.cos(t);
    const ny = Math.sin(t);
    amostras.push({ x: circulo.x + circulo.r * nx, y: circulo.y + circulo.r * ny, nx, ny });
  }
  // fluxo através do círculo: > 0 saindo, < 0 entrando
  const fluxos = amostras.map((a) => {
    if (opcoes.parar(a.x, a.y)) return 0; // ponto coberto por um ímã
    const b = campo(a.x, a.y);
    return b.bx * a.nx + b.by * a.ny;
  });
  const linhaCompleta = (p) => linhaNosDoisSentidos(campo, p, opcoes);
  if (circulo.saindo) {
    for (const p of distribuirSementes(amostras, fluxos.map((f) => Math.max(0, f)), n)) {
      linhas.push(linhaCompleta(p).pontos);
    }
  }
  if (circulo.entrando) {
    for (const p of distribuirSementes(amostras, fluxos.map((f) => Math.max(0, -f)), n)) {
      const l = linhaCompleta(p);
      if (l.inicio === 'fora') linhas.push(l.pontos);
    }
  }
}

/**
 * Segue a linha que passa por p nos dois sentidos e junta as duas partes
 * (no sentido de B). Se ela se fecha (como em volta de um fio), basta
 * segui-la uma vez.
 */
function linhaNosDoisSentidos(campo, p, opcoes) {
  const frente = tracarLinha(campo, p.x, p.y, 1, opcoes);
  if (frente.fim === 'fechada') {
    frente.pontos.push(frente.pontos[0]);
    return { pontos: frente.pontos, inicio: 'fechada' };
  }
  const atras = tracarLinha(campo, p.x, p.y, -1, opcoes);
  return { pontos: atras.pontos.reverse().concat(frente.pontos.slice(1)), inicio: atras.fim };
}

/**
 * Linhas que atravessam um segmento (o miolo de uma espira ou de um
 * solenoide, ou um raio que sai de um fio). Os pontos de partida ficam
 * mais juntos onde passa mais campo pelo segmento (fluxo maior).
 *
 * @param {{a:{x:number,y:number}, b:{x:number,y:number}, n:number}} segmento
 */
function linhasPeloSegmento(segmento, campo, opcoes, linhas) {
  const { a, b, n } = segmento;
  const K = 200;
  const comp = Math.hypot(b.x - a.x, b.y - a.y);
  if (!(comp > 0)) return;
  const nx = -(b.y - a.y) / comp; // normal ao segmento
  const ny = (b.x - a.x) / comp;
  const amostras = [];
  const pesos = [];
  for (let k = 0; k < K; k++) {
    const t = (k + 0.5) / K;
    const p = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    amostras.push(p);
    if (opcoes.parar(p.x, p.y)) {
      pesos.push(0);
    } else {
      const bp = campo(p.x, p.y);
      pesos.push(Math.abs(bp.bx * nx + bp.by * ny));
    }
  }
  for (const p of distribuirSementes(amostras, pesos, n)) {
    linhas.push(linhaNosDoisSentidos(campo, p, opcoes).pontos);
  }
}

/** Pontos na borda da área visível, com a normal apontando para dentro. */
function amostrarBorda(v, n) {
  const w = v.x1 - v.x0;
  const h = v.y1 - v.y0;
  const perimetro = 2 * (w + h);
  const l = perimetro / n;
  const pts = [];
  for (let i = 0; i < n; i++) {
    let d = (i + 0.5) * l;
    if (d < w) pts.push({ x: v.x0 + d, y: v.y0, nx: 0, ny: 1, l });
    else if ((d -= w) < h) pts.push({ x: v.x1, y: v.y0 + d, nx: -1, ny: 0, l });
    else if ((d -= h) < w) pts.push({ x: v.x1 - d, y: v.y1, nx: 0, ny: -1, l });
    else pts.push({ x: v.x0, y: v.y1 - (d - w), nx: 1, ny: 0, l });
  }
  return pts;
}
