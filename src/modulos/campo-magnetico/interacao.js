/**
 * Interação entre ímãs: os ímãs deslizam e giram sobre uma mesa lisa,
 * vista de cima, empurrados e girados pelo campo das outras fontes.
 *
 * Modelo de força (só para o movimento; o campo desenhado e medido
 * continua o de imas.js):
 *  - cada ímã (ou pedaço) é dividido em pequenos ímãs, dipolos de cerca
 *    de 1 cm: a barra, ao longo do comprimento; a ferradura, ao longo da
 *    linha central (seguindo a curva); o disco é um dipolo só. Assim o
 *    campo perto das pontas fica parecido com o de dois polos;
 *  - entre dois dipolos a e b, a energia é U = −m_a·B_b, com o campo do
 *    dipolo "suavizado" a curta distância: r³ vira (r² + ε²)^(3/2), em que
 *    ε é mais ou menos metade do tamanho do pedacinho. Longe (r ≫ ε) é a
 *    fórmula do dipolo; perto, a força não cresce sem limite;
 *  - força: F = ∇(m·B), calculada numericamente (diferenças centrais);
 *    como U depende só de r_a − r_b, a força de A sobre B é exatamente
 *    oposta à de B sobre A (3ª lei de Newton);
 *  - torque: τ = m × B em cada dipolo, mais r × F (a força num dipolo
 *    fora do centro de massa também faz girar);
 *  - fontes de corrente (fio, espira, solenoide) ficam paradas: o campo
 *    delas (lei de Biot–Savart) age sobre os ímãs do mesmo jeito.
 *    O campo da Terra não entra: é fraco demais para mover os ímãs.
 *
 * Movimento: massa e momento de inércia de cada ímã, atrito com a mesa
 * (estático e cinético) e amortecimento, para os ímãs pararem. Colisões:
 * cada ímã tem a borda coberta por pequenos círculos; ao se tocarem, os
 * ímãs não se atravessam (choque sem quique) e ficam encostados.
 */
import { MU0 } from './fisica.js';
import {
  COMPRIMENTO_FERRADURA,
  DISCO,
  FERRADURA,
  SEPARACAO_POLOS_FERRADURA,
  amostrarContorno,
  chaveDaForma,
  comprimentoDaBarra,
  contemPonto,
  larguraDaBarra,
  pontoDaFerradura,
  raioEnvolvente,
  trechoDaFerradura,
} from './imas.js';

const K = MU0 / (4 * Math.PI);

/** Ímãs que interagem (as correntes ficam fixas). */
export const ehImaMovel = (o) => o.tipo === 'barra' || o.tipo === 'disco' || o.tipo === 'ferradura';

/** Parâmetros da mesa (SI). */
export const MESA = {
  /** massa (kg) de cada ímã inteiro; um pedaço tem a fração do volume */
  massa: { barra: 0.05, disco: 0.02, ferradura: 0.08 },
  g: 9.8,
  atrito: 0.01, // mesa lisa: coeficiente de atrito pequeno
  /** tempo (s) em que o amortecimento reduz a velocidade a 37% */
  amortecimento: 0.35,
  /** atrito no contato entre dois ímãs (faz os ímãs grudados não escorregarem) */
  atritoContato: 0.4,
  /** passo máximo da simulação (s) */
  passo: 1 / 400,
  /** abaixo disso, parado (m/s e rad/s) */
  velocidadeParado: 0.002,
  giroParado: 0.05,
  /** aceleração máxima (m/s²): evita saltos perto dos fios */
  aceleracaoMaxima: 30,
  /** velocidade máxima (m/s) e giro máximo (rad/s) de um ímã */
  velocidadeMaxima: 0.5,
  giroMaximo: 40,
  /** velocidade máxima (m/s) com que um contato desfaz uma sobreposição */
  separacaoMaxima: 0.05,
  /**
   * Distância mínima (m) no cálculo do campo entre os pedacinhos de dois
   * ímãs: mais perto que isso, a força para de crescer (nunca é infinita).
   */
  distanciaMinima: 0.004,
};

/** Tamanho dos pedacinhos (dipolos) em que cada ímã é dividido (m). */
const PEDACINHO = 0.01;

// ---- Forma do corpo: dipolos, massa, centro de massa e círculos de colisão ----

const corpos = new Map();

/** Fração do volume do ímã inteiro (como em quebrar.js, sem importar). */
function fracaoDoVolume(ima) {
  if (ima.tipo === 'barra') return (ima.fracao ?? 1) * (ima.fracaoLargura ?? 1);
  if (ima.tipo === 'disco') return ima.metade === undefined ? 1 : 1 / 2;
  const t = trechoDaFerradura(ima);
  return ((t.u1 - t.u0) / COMPRIMENTO_FERRADURA) * ((t.w1 - t.w0) / FERRADURA.espessura);
}

/**
 * Corpo de um ímã, no referencial dele (relativo ao ponto x, y, sem
 * girar), para o momento magnético 1 A·m² (os dipolos são multiplicados
 * pelo momento do ímã):
 *  - dipolos: [{ x, y, mx, my }] e eps (m, a suavização);
 *  - centro: centro de massa; fracao: do volume do ímã inteiro;
 *  - giro: raio de giração (m), I = massa · giro²;
 *  - bolas: círculos { x, y } de raio `raioBola` cobrindo a borda.
 */
export function corpoDoIma(ima) {
  const chave = chaveDaForma(ima);
  let c = corpos.get(chave);
  if (c) return c;
  const dipolos = [];
  let eps;
  if (ima.tipo === 'barra') {
    const L = comprimentoDaBarra(ima);
    const W = larguraDaBarra(ima);
    const n = Math.max(1, Math.round(L / PEDACINHO));
    for (let i = 0; i < n; i++) dipolos.push({ x: -L / 2 + ((i + 0.5) * L) / n, y: 0, mx: 1 / n, my: 0 });
    eps = 0.6 * Math.max(L / n, W / 2);
  } else if (ima.tipo === 'disco') {
    dipolos.push({ x: 0, y: 0, mx: 1, my: 0 });
    eps = (ima.metade === undefined ? 0.6 : 0.5) * DISCO.raio;
  } else {
    // ferradura: dipolos ao longo da linha central, do S para o N (−t);
    // a soma é uma cadeia que equivale aos dois polos nas faces
    const t = trechoDaFerradura(ima);
    const o = ima.origem ?? { x: 0, y: 0 };
    const comprimento = t.u1 - t.u0;
    const n = Math.max(2, Math.round(comprimento / PEDACINHO));
    const du = comprimento / n;
    const wc = (t.w0 + t.w1) / 2;
    // polo do pedaço (para momento 1): q = 1/(d·fu), e cada dipolo vale q·du
    const q = 1 / (SEPARACAO_POLOS_FERRADURA * (comprimento / COMPRIMENTO_FERRADURA));
    // cada dipolo vai do fim ao começo do seu trecho (do lado S para o
    // lado N): somados, dão exatamente q × (ponta N − ponta S)
    for (let i = 0; i < n; i++) {
      const p = pontoDaFerradura(t.u0 + (i + 0.5) * du, wc);
      const ini = pontoDaFerradura(t.u0 + i * du, wc);
      const fim = pontoDaFerradura(t.u0 + (i + 1) * du, wc);
      dipolos.push({ x: p.x - o.x, y: p.y - o.y, mx: q * (ini.x - fim.x), my: q * (ini.y - fim.y) });
    }
    eps = 0.6 * Math.max(du, (t.w1 - t.w0) / 2);
  }
  // centro de massa e momento de inércia, por amostragem da área
  const R = raioEnvolvente(ima);
  const passo = R / 40;
  const teste = { ...ima, x: 0, y: 0, angulo: 0 };
  let n = 0;
  let sx = 0;
  let sy = 0;
  const pts = [];
  for (let x = -R; x <= R; x += passo) {
    for (let y = -R; y <= R; y += passo) {
      if (!contemPonto(teste, x, y)) continue;
      pts.push(x, y);
      sx += x;
      sy += y;
      n++;
    }
  }
  const centro = { x: sx / n, y: sy / n };
  let r2 = 0;
  for (let k = 0; k < pts.length; k += 2) r2 += (pts[k] - centro.x) ** 2 + (pts[k + 1] - centro.y) ** 2;
  const giro = Math.sqrt(r2 / n);
  // círculos de colisão: na borda, um pouco para dentro
  const espessura =
    ima.tipo === 'barra'
      ? Math.min(comprimentoDaBarra(ima), larguraDaBarra(ima))
      : ima.tipo === 'disco'
        ? DISCO.raio
        : trechoDaFerradura(ima).w1 - trechoDaFerradura(ima).w0;
  const raioBola = Math.min(0.003, 0.45 * espessura);
  const perimetro = amostrarContorno(ima, -raioBola, 1)[0].l;
  const nb = Math.max(8, Math.ceil(perimetro / (1.2 * raioBola)));
  const bolas = amostrarContorno(ima, -raioBola, nb).map((p) => ({ x: p.x, y: p.y }));
  eps = Math.max(eps, MESA.distanciaMinima);
  c = { dipolos, eps, centro, giro, bolas, raioBola, fracao: fracaoDoVolume(ima) };
  corpos.set(chave, c);
  return c;
}

/** Massa (kg) de um ímã ou pedaço. */
export function massaDoIma(ima) {
  return MESA.massa[ima.tipo] * corpoDoIma(ima).fracao;
}

/** Um ponto do referencial do ímã, no mundo. */
function noMundo(ima, p) {
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return { x: ima.x + p.x * c - p.y * s, y: ima.y + p.x * s + p.y * c };
}

/** Centro de massa do ímã, no mundo. */
export function centroDeMassa(ima) {
  return noMundo(ima, corpoDoIma(ima).centro);
}

/** Os dipolos do ímã no mundo: [{ x, y, mx, my, eps }]. */
export function dipolosNoMundo(ima) {
  const corpo = corpoDoIma(ima);
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  const m = ima.momento;
  return corpo.dipolos.map((d) => ({
    x: ima.x + d.x * c - d.y * s,
    y: ima.y + d.x * s + d.y * c,
    mx: m * (d.mx * c - d.my * s),
    my: m * (d.mx * s + d.my * c),
    eps: corpo.eps,
  }));
}

// ---- Dipolo com dipolo ----

/**
 * Campo (T) do dipolo b no ponto (x, y), suavizado: r³ → (r² + ε²)^(3/2).
 */
export function campoDipoloSuave(b, x, y, eps = 0) {
  const rx = x - b.x;
  const ry = y - b.y;
  const s2 = rx * rx + ry * ry + eps * eps;
  if (s2 === 0) return { bx: 0, by: 0 };
  const s = Math.sqrt(s2);
  const s3 = s2 * s;
  const s5 = s3 * s2;
  const mr = b.mx * rx + b.my * ry;
  return { bx: K * ((3 * mr * rx) / s5 - b.mx / s3), by: K * ((3 * mr * ry) / s5 - b.my / s3) };
}

/** Energia (J) do par de dipolos: U = −m_a · B_b(r_a). Simétrica em a e b. */
export function energiaDoPar(a, b, eps = Math.max(a.eps ?? 0, b.eps ?? 0)) {
  const B = campoDipoloSuave(b, a.x, a.y, eps);
  return -(a.mx * B.bx + a.my * B.by);
}

const H = 1e-6; // passo (m) das derivadas numéricas

/**
 * Força (N) do dipolo b sobre o dipolo a: F = ∇(m_a · B_b) = −∇U,
 * por diferenças centrais na posição de a.
 */
export function forcaEntreDipolos(a, b, eps = Math.max(a.eps ?? 0, b.eps ?? 0)) {
  const U = (dx, dy) => energiaDoPar({ ...a, x: a.x + dx, y: a.y + dy }, b, eps);
  return {
    fx: -(U(H, 0) - U(-H, 0)) / (2 * H),
    fy: -(U(0, H) - U(0, -H)) / (2 * H),
  };
}

/** Componente z de m × B (torque de um dipolo num campo, N·m). */
const torqueDoCampo = (m, B) => m.mx * B.by - m.my * B.bx;
/** Componente z de r × F. */
const cruz = (rx, ry, f) => rx * f.fy - ry * f.fx;

// ---- Forças e torques em todos os ímãs ----

/**
 * Forças e torques magnéticos em cada ímã da lista.
 * `campoExterno(x, y)`: campo (T) das fontes fixas (correntes), ou null.
 * Devolve { porIma: Map(ima → { fx, fy, tau }), pares: [{ a, b, fx, fy, radial }] },
 * em que (fx, fy) nos pares é a força de a sobre b e radial > 0 quer dizer
 * repulsão (a força empurra b para longe de a).
 */
export function calcularForcas(imas, campoExterno = null) {
  const lista = imas.filter(ehImaMovel);
  const dados = lista.map((ima) => ({ ima, dipolos: dipolosNoMundo(ima), cm: centroDeMassa(ima) }));
  const porIma = new Map(lista.map((ima) => [ima, { fx: 0, fy: 0, tau: 0 }]));
  const pares = [];
  for (let i = 0; i < dados.length; i++) {
    const A = dados[i];
    const fa = porIma.get(A.ima);
    for (let j = i + 1; j < dados.length; j++) {
      const B = dados[j];
      const fb = porIma.get(B.ima);
      let px = 0; // força de A sobre B (soma)
      let py = 0;
      for (const a of A.dipolos) {
        for (const b of B.dipolos) {
          const eps = Math.max(a.eps, b.eps);
          const f = forcaEntreDipolos(b, a, eps); // de a sobre b
          // 3ª lei: em a, a força oposta
          fb.fx += f.fx;
          fb.fy += f.fy;
          fa.fx -= f.fx;
          fa.fy -= f.fy;
          px += f.fx;
          py += f.fy;
          fb.tau += torqueDoCampo(b, campoDipoloSuave(a, b.x, b.y, eps)) + cruz(b.x - B.cm.x, b.y - B.cm.y, f);
          fa.tau +=
            torqueDoCampo(a, campoDipoloSuave(b, a.x, a.y, eps)) + cruz(a.x - A.cm.x, a.y - A.cm.y, { fx: -f.fx, fy: -f.fy });
        }
      }
      const dx = B.cm.x - A.cm.x;
      const dy = B.cm.y - A.cm.y;
      const d = Math.hypot(dx, dy) || 1;
      pares.push({ a: A.ima, b: B.ima, fx: px, fy: py, radial: (px * dx + py * dy) / d });
    }
    if (campoExterno) {
      // correntes (fixas): F = ∇(m·B) numericamente, τ = m × B
      for (const a of A.dipolos) {
        const mB = (x, y) => {
          const b = campoExterno(x, y);
          return a.mx * b.bx + a.my * b.by;
        };
        const f = {
          fx: (mB(a.x + H, a.y) - mB(a.x - H, a.y)) / (2 * H),
          fy: (mB(a.x, a.y + H) - mB(a.x, a.y - H)) / (2 * H),
        };
        fa.fx += f.fx;
        fa.fy += f.fy;
        fa.tau += torqueDoCampo(a, campoExterno(a.x, a.y)) + cruz(a.x - A.cm.x, a.y - A.cm.y, f);
      }
    }
  }
  return { porIma, pares };
}

// ---- Movimento ----

/** Um número de verdade (nem NaN, nem infinito)? */
const finito = (...vs) => vs.every(Number.isFinite);
const posicaoValida = (ima) => finito(ima.x, ima.y, ima.angulo, ima.momento);
const velocidadeValida = (v) => finito(v.vx, v.vy, v.w);

/** Última posição válida de cada ímã (para voltar a ela se algo der errado). */
const ultimaValida = new WeakMap();
const guardar = (ima) => ultimaValida.set(ima, { x: ima.x, y: ima.y, angulo: ima.angulo, momento: ima.momento });

/**
 * Volta o ímã à última posição válida (ou ao centro, se nunca teve uma) e
 * o deixa parado.
 */
function restaurar(ima, v) {
  const p = ultimaValida.get(ima);
  if (p) Object.assign(ima, p);
  else {
    if (!finito(ima.x)) ima.x = 0;
    if (!finito(ima.y)) ima.y = 0;
    if (!finito(ima.angulo)) ima.angulo = 0;
    if (!finito(ima.momento)) ima.momento = 1;
  }
  if (v) {
    v.vx = 0;
    v.vy = 0;
    v.w = 0;
  }
}

/** Avisa no console (uma vez a cada segundo, no máximo). */
let ultimoAviso = -Infinity;
function avisar(texto) {
  const agora = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (agora - ultimoAviso < 1000) return;
  ultimoAviso = agora;
  console.warn(`Interação entre ímãs: ${texto}`);
}

/**
 * Avança a simulação da mesa em `dt` segundos.
 *  - `mov`: Map(id → { vx, vy, w }) com as velocidades (do centro de
 *    massa, m/s, e de giro, rad/s); é atualizado;
 *  - `opcoes.presos`: Set de ímãs que não se movem (fixados ou na mão);
 *  - `opcoes.campoExterno`: campo das correntes, ou null;
 *  - `opcoes.limites`: { x0, y0, x1, y1 } (m): a área onde os ímãs ficam.
 * Devolve { movendo, forcas } (forcas: o último calcularForcas).
 *
 * Proteção: se alguma posição, ângulo, momento, velocidade ou força deixar
 * de ser um número finito, o passo é descartado, os ímãs voltam à última
 * posição válida, ficam parados, e um aviso vai para o console.
 */
export function passoMesa(imas, mov, dt, opcoes = {}) {
  const lista = imas.filter(ehImaMovel);
  const presos = opcoes.presos ?? new Set();
  for (const ima of lista) {
    if (!mov.has(ima.id)) mov.set(ima.id, { vx: 0, vy: 0, w: 0 });
    const v = mov.get(ima.id);
    if (!posicaoValida(ima) || !velocidadeValida(v)) {
      avisar('um ímã chegou com posição ou velocidade inválida e voltou à última posição válida.');
      restaurar(ima, v);
    } else guardar(ima);
  }
  const parado = () => ({ movendo: false, forcas: calcularForcas(lista, opcoes.campoExterno ?? null) });
  // passo de tempo nulo (dois quadros no mesmo instante) ou inválido: nada a fazer
  if (!(dt > 0) || !finito(dt)) {
    const movendo = lista.some((ima) => {
      const v = mov.get(ima.id);
      return Math.hypot(v.vx, v.vy) > MESA.velocidadeParado || Math.abs(v.w) > MESA.giroParado;
    });
    return { ...parado(), movendo };
  }
  const n = Math.max(1, Math.ceil(dt / MESA.passo));
  const h = dt / n;
  let forcas = null;
  for (let k = 0; k < n; k++) {
    forcas = calcularForcas(lista, opcoes.campoExterno ?? null);
    const invalidas = lista.filter((ima) => {
      const f = forcas.porIma.get(ima);
      return !finito(f.fx, f.fy, f.tau);
    });
    if (invalidas.length) return descartar(lista, mov, 'uma força deu um valor inválido; o passo foi descartado.');
    for (const ima of lista) {
      const v = mov.get(ima.id);
      if (presos.has(ima)) {
        v.vx = 0;
        v.vy = 0;
        v.w = 0;
        continue;
      }
      acelerar(ima, v, forcas.porIma.get(ima), h);
    }
    resolverColisoes(lista, mov, presos, h);
    for (const ima of lista) {
      if (presos.has(ima)) continue;
      const v = mov.get(ima.id);
      atritoDaMesa(ima, v, h);
      limitarVelocidade(v);
      mover(ima, v, h);
    }
    if (opcoes.limites) manterNaMesa(lista, mov, opcoes.limites);
    if (lista.some((ima) => !posicaoValida(ima) || !velocidadeValida(mov.get(ima.id)))) {
      return descartar(lista, mov, 'uma posição ou velocidade deu um valor inválido; o passo foi descartado.');
    }
    for (const ima of lista) guardar(ima);
  }
  const movendo = lista.some((ima) => {
    const v = mov.get(ima.id);
    return Math.hypot(v.vx, v.vy) > MESA.velocidadeParado || Math.abs(v.w) > MESA.giroParado;
  });
  return { movendo, forcas };
}

/** Descarta o passo: todos voltam à última posição válida, parados. */
function descartar(lista, mov, texto) {
  avisar(texto);
  for (const ima of lista) restaurar(ima, mov.get(ima.id));
  return { movendo: false, forcas: calcularForcas(lista.filter(posicaoValida)) };
}

/** Limita a velocidade e o giro de um ímã. */
function limitarVelocidade(v) {
  const s = Math.hypot(v.vx, v.vy);
  if (s > MESA.velocidadeMaxima) {
    v.vx *= MESA.velocidadeMaxima / s;
    v.vy *= MESA.velocidadeMaxima / s;
  }
  if (Math.abs(v.w) > MESA.giroMaximo) v.w = Math.sign(v.w) * MESA.giroMaximo;
}

/** Muda a velocidade de um ímã livre pela força e pelo torque magnéticos. */
function acelerar(ima, v, f, h) {
  const corpo = corpoDoIma(ima);
  const m = massaDoIma(ima);
  let ax = f.fx / m;
  let ay = f.fy / m;
  const a = Math.hypot(ax, ay);
  if (a > MESA.aceleracaoMaxima) {
    ax *= MESA.aceleracaoMaxima / a;
    ay *= MESA.aceleracaoMaxima / a;
  }
  v.vx += ax * h;
  v.vy += ay * h;
  v.w += (f.tau / (m * corpo.giro * corpo.giro)) * h;
  limitarVelocidade(v);
}

/**
 * Atrito com a mesa, depois dos contatos (sobre o movimento de verdade):
 * diminui a velocidade num valor fixo a cada passo, sem inverter o
 * sentido. Uma força menor que o atrito (F < μ·m·g) não consegue tirar o
 * ímã do lugar. O amortecimento faz o movimento acabar de vez.
 */
function atritoDaMesa(ima, v, h) {
  const giro = corpoDoIma(ima).giro;
  reduzir(v, 'vx', 'vy', MESA.atrito * MESA.g * h);
  // o atrito age, em média, a uma distância igual ao raio de giração
  const freio = ((MESA.atrito * MESA.g) / giro) * h;
  v.w = Math.abs(v.w) <= freio ? 0 : v.w - Math.sign(v.w) * freio;
  const amortecer = Math.exp(-h / MESA.amortecimento);
  v.vx *= amortecer;
  v.vy *= amortecer;
  v.w *= amortecer;
}

/** Move o centro de massa e gira o ímã em volta dele. */
function mover(ima, v, h) {
  const corpo = corpoDoIma(ima);
  const cm = centroDeMassa(ima);
  ima.angulo += v.w * h;
  const novo = noMundo({ x: 0, y: 0, angulo: ima.angulo }, corpo.centro);
  ima.x = cm.x + v.vx * h - novo.x;
  ima.y = cm.y + v.vy * h - novo.y;
}

/** Diminui o módulo do vetor (o, p) de `v` em `quanto`, sem inverter. */
function reduzir(v, o, p, quanto) {
  const s = Math.hypot(v[o], v[p]);
  if (s <= quanto) {
    v[o] = 0;
    v[p] = 0;
  } else {
    v[o] *= 1 - quanto / s;
    v[p] *= 1 - quanto / s;
  }
}

/** Círculos de colisão de um ímã, no mundo. */
export function bolasNoMundo(ima) {
  const corpo = corpoDoIma(ima);
  return corpo.bolas.map((b) => noMundo(ima, b));
}

/**
 * Pontos de contato entre dois ímãs: [{ x, y, nx, ny, prof }], com a
 * normal de a para b e a profundidade (m) da sobreposição.
 */
export function contatosEntre(a, b) {
  const ra = corpoDoIma(a).raioBola;
  const rb = corpoDoIma(b).raioBola;
  const ca = centroDeMassa(a);
  const cb = centroDeMassa(b);
  if (Math.hypot(cb.x - ca.x, cb.y - ca.y) > raioEnvolvente(a) + raioEnvolvente(b) + 0.03) return [];
  const contatos = [];
  const bb = bolasNoMundo(b);
  const alcanceB = raioEnvolvente(b) + 0.02 + ra;
  for (const p of bolasNoMundo(a)) {
    if (Math.hypot(p.x - b.x, p.y - b.y) > alcanceB) continue;
    for (const q of bb) {
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy);
      const prof = ra + rb - d;
      if (prof <= 0 || d === 0) continue;
      contatos.push({ x: p.x + (dx / d) * ra, y: p.y + (dy / d) * ra, nx: dx / d, ny: dy / d, prof });
    }
  }
  return contatos;
}

/**
 * Os ímãs não se atravessam. Em cada contato, um impulso (empurrão
 * instantâneo) igual e oposto nos dois ímãs anula a velocidade de
 * aproximação (choque sem quique) e, se já há sobreposição, dá uma
 * pequena velocidade de separação. O atrito no contato segura o
 * escorregamento. Os impulsos são aplicados várias vezes, acumulados.
 */
function resolverColisoes(lista, mov, presos, h) {
  const pares = [];
  for (let i = 0; i < lista.length; i++) {
    for (let j = i + 1; j < lista.length; j++) {
      const A = lista[i];
      const B = lista[j];
      const ia = inversos(A, presos);
      const ib = inversos(B, presos);
      if (ia.m + ib.m === 0) continue;
      const contatos = contatosEntre(A, B);
      if (!contatos.length) continue;
      const cA = centroDeMassa(A);
      const cB = centroDeMassa(B);
      for (const c of contatos) {
        c.rA = { x: c.x - cA.x, y: c.y - cA.y };
        c.rB = { x: c.x - cB.x, y: c.y - cB.y };
        const rnA = c.rA.x * c.ny - c.rA.y * c.nx;
        const rnB = c.rB.x * c.ny - c.rB.y * c.nx;
        c.kn = 1 / (ia.m + ib.m + ia.i * rnA * rnA + ib.i * rnB * rnB);
        const rtA = c.rA.x * c.nx + c.rA.y * c.ny; // r × t, com t = (−ny, nx)
        const rtB = c.rB.x * c.nx + c.rB.y * c.ny;
        c.kt = 1 / (ia.m + ib.m + ia.i * rtA * rtA + ib.i * rtB * rtB);
        // velocidade de separação desejada, para desfazer a sobreposição
        c.alvo = Math.min(MESA.separacaoMaxima, (0.2 * Math.max(0, c.prof - 0.0002)) / h);
        c.jn = 0;
        c.jt = 0;
      }
      pares.push({ va: mov.get(A.id), vb: mov.get(B.id), ia, ib, contatos });
    }
  }
  for (let iter = 0; iter < 8; iter++) {
    for (const { va, vb, ia, ib, contatos } of pares) {
      for (const c of contatos) {
        const { rA, rB } = c;
        const vrx = vb.vx - vb.w * rB.y - (va.vx - va.w * rA.y);
        const vry = vb.vy + vb.w * rB.x - (va.vy + va.w * rA.x);
        // normal: impulso acumulado nunca negativo (o contato só empurra)
        const vn = vrx * c.nx + vry * c.ny;
        const novo = Math.max(0, c.jn + c.kn * (c.alvo - vn));
        const dj = novo - c.jn;
        c.jn = novo;
        aplicar(va, ia, rA, -c.nx * dj, -c.ny * dj);
        aplicar(vb, ib, rB, c.nx * dj, c.ny * dj);
        // atrito: limitado a μ vezes o impulso normal
        const tx = -c.ny;
        const ty = c.nx;
        const vt = (vrx - c.nx * vn) * tx + (vry - c.ny * vn) * ty;
        const limite = MESA.atritoContato * c.jn;
        const novoT = Math.max(-limite, Math.min(limite, c.jt - c.kt * vt));
        const dt = novoT - c.jt;
        c.jt = novoT;
        aplicar(va, ia, rA, -tx * dt, -ty * dt);
        aplicar(vb, ib, rB, tx * dt, ty * dt);
      }
    }
  }
}

/** Inversos da massa e do momento de inércia (0 se o ímã está preso). */
function inversos(ima, presos) {
  if (presos.has(ima)) return { m: 0, i: 0 };
  const corpo = corpoDoIma(ima);
  const m = massaDoIma(ima);
  return { m: 1 / m, i: 1 / (m * corpo.giro * corpo.giro) };
}

function aplicar(v, inv, r, jx, jy) {
  v.vx += jx * inv.m;
  v.vy += jy * inv.m;
  v.w += (r.x * jy - r.y * jx) * inv.i;
}

/**
 * As bordas da área visível seguram os ímãs: o ímã inteiro (não só o
 * centro) fica dentro; se for empurrado para a borda, para nela.
 */
function manterNaMesa(lista, mov, { x0, y0, x1, y1 }) {
  for (const ima of lista) {
    const v = mov.get(ima.id);
    const r = corpoDoIma(ima).raioBola;
    let xmin = Infinity;
    let xmax = -Infinity;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const b of bolasNoMundo(ima)) {
      xmin = Math.min(xmin, b.x - r);
      xmax = Math.max(xmax, b.x + r);
      ymin = Math.min(ymin, b.y - r);
      ymax = Math.max(ymax, b.y + r);
    }
    const dx = ajusteNaFaixa(xmin, xmax, x0, x1);
    const dy = ajusteNaFaixa(ymin, ymax, y0, y1);
    if (dx) {
      ima.x += dx;
      if (v.vx * dx < 0) v.vx = 0; // ia para fora: para na borda
    }
    if (dy) {
      ima.y += dy;
      if (v.vy * dy < 0) v.vy = 0;
    }
  }
}

/** Quanto mover [a, b] para caber em [lo, hi] (centraliza, se não couber). */
function ajusteNaFaixa(a, b, lo, hi) {
  if (!finito(a, b, lo, hi)) return 0;
  if (b - a > hi - lo) return (lo + hi) / 2 - (a + b) / 2;
  if (a < lo) return lo - a;
  if (b > hi) return hi - b;
  return 0;
}

/** Mensagem curta sobre um par de ímãs que se atraem ou se repelem. */
export function mensagemDoPar(par) {
  return par.radial > 0 ? 'Polos iguais se repelem.' : 'Polos opostos se atraem.';
}

export const PERGUNTA_INTERACAO =
  'Se você soltar um ímã perto de outro, com o polo norte virado para o polo norte do outro, o que acontece primeiro: ele se afasta ou ele gira?';
export const RESPOSTA_INTERACAO =
  'Depende da posição, mas em geral os dois efeitos aparecem juntos: a repulsão empurra o ímã para longe, e o torque tende a girá-lo até que um polo sul fique de frente para o norte do outro. Se ele conseguir girar, passa a ser atraído e os dois acabam grudados.';
