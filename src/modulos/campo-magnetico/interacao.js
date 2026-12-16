/**
 * Interação entre ímãs: os ímãs deslizam e giram sobre uma mesa lisa,
 * vista de cima, empurrados e girados pelo campo das outras fontes.
 *
 * Modelo de força (o mesmo modelo de ímã do campo desenhado e medido,
 * imas.js):
 *  - ímã em barra (ou pedaço): prisma uniformemente magnetizado, com as
 *    os polos N e S espalhados pelas faces das pontas. Quando um ímã sente o
 *    campo de uma barra, esse campo é calculado com a fórmula exata das
 *    faces (somarPrisma, em fisica.js), o mesmo das bússolas e do
 *    gaussímetro. Os polos da própria barra entram como pontos de Gauss
 *    ao longo de cada face (no plano do meio), cada um com força F = q·B;
 *  - disco: um dipolo; ferradura: dipolos de cerca de 1 cm ao longo da
 *    linha central (seguindo a curva), que somados equivalem aos polos
 *    nas pontas. Entre dois desses dipolos a e b, a energia é
 *    U = −m_a·B_b, com o campo do dipolo "suavizado" a curta distância:
 *    r³ vira (r² + ε²)^(3/2), com ε mais ou menos metade do pedacinho;
 *  - força num dipolo: F = ∇(m·B), calculada numericamente (diferenças
 *    centrais); num pedacinho de polo, de intensidade q: F = q·B;
 *  - cada par de ímãs é calculado uma vez só: a força de A sobre B é
 *    exatamente oposta à de B sobre A (3ª lei de Newton), e os torques
 *    dos dois somam zero (conservação do momento angular);
 *  - torque: τ = m × B em cada dipolo, mais r × F (a força num dipolo ou
 *    num pedacinho de polo fora do centro de massa também faz girar);
 *  - fontes de corrente (fio, espira, solenoide) ficam paradas: o campo
 *    delas (lei de Biot–Savart) age sobre os ímãs do mesmo jeito.
 *    O campo da Terra não entra: é fraco demais para mover os ímãs.
 *
 * Movimento: massa e momento de inércia de cada ímã, atrito com a mesa
 * (estático e cinético) e amortecimento, para os ímãs pararem. O giro tem
 * um amortecimento que acompanha a "mola magnética" (quanto mais forte o
 * campo, mais forte o freio): o ímã gira até se alinhar e para, oscilando
 * no máximo um pouco. Velocidades muito pequenas por um instante viram
 * zero (o ímã assenta).
 *
 * Colisões: cada ímã é um polígono convexo com a sua orientação (a barra e
 * os pedaços de barra, um retângulo; o disco, um polígono de muitos lados;
 * a ferradura, uma fileira de quadriláteros ao longo da curva). Os
 * contatos saem do teorema do eixo separador, com até dois pontos por
 * face (face com face, como dois tijolos encostados). As velocidades de
 * aproximação são anuladas (choque sem quique) e, se houver sobreposição
 * (por exemplo, logo depois de um corte), as posições são separadas aos
 * poucos, sem dar velocidade aos ímãs (assim nada ganha energia).
 */
import { MU0, somarPrisma } from './fisica.js';
import {
  COMPRIMENTO_FERRADURA,
  DISCO,
  FERRADURA,
  PERNA_FERRADURA,
  SEPARACAO_POLOS_FERRADURA,
  chaveDaForma,
  comprimentoDaBarra,
  contemPonto,
  contornoLocal,
  larguraDaBarra,
  pontoDaFerradura,
  prismasDoIma,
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
  /**
   * Amortecimento do giro, em fração do amortecimento crítico da "mola
   * magnética" (1 = crítico, sem oscilar; um pouco menos, oscila um pouco).
   */
  amortecimentoGiro: 0.8,
  /** tempo (s) devagar (abaixo de velocidadeParado e giroParado) para assentar */
  tempoParaAssentar: 0.25,
  /**
   * Um ímã que, em `janelaSono` segundos, quase não sai do lugar (menos de
   * `deslocamentoSono` m e `giroSono` rad) "dorme": fica parado até a força
   * sobre ele mudar ou um ímã em movimento esbarrar nele.
   */
  janelaSono: 0.5,
  deslocamentoSono: 0.0003,
  giroSono: 0.01,
  /** quanto a força muda para acordar: fração do atrito estático e da força */
  acordarAtrito: 0.3,
  acordarFracao: 0.03,
  /** atrito no contato entre dois ímãs (faz os ímãs grudados não escorregarem) */
  atritoContato: 0.4,
  /** passo máximo da simulação (s); menor com ímãs próximos */
  passo: 1 / 400,
  passoPerto: 1 / 800,
  /** em cada passo, no máximo este giro (rad) e este deslocamento (m) */
  giroPorPasso: 0.02,
  deslocamentoPorPasso: 0.0005,
  /** no máximo tantos passos por quadro */
  passosMaximos: 80,
  /** abaixo disso, parado (m/s e rad/s) */
  velocidadeParado: 0.002,
  giroParado: 0.05,
  /** aceleração máxima (m/s²) pela força das correntes: evita saltos perto dos fios */
  aceleracaoMaxima: 30,
  /** velocidade máxima (m/s) e giro máximo (rad/s) de um ímã */
  velocidadeMaxima: 0.5,
  giroMaximo: 40,
  /** distância (m) abaixo da qual dois ímãs já contam como encostados */
  margemContato: 0.0005,
  /** sobreposição (m) tolerada no contato (abaixo disso, nada a corrigir) */
  folgaContato: 0.0001,
  /** quanto (m) uma sobreposição pode ser desfeita a cada passo, no máximo */
  correcaoMaxima: 0.0002,
  /** acima desta sobreposição (m), separa pela linha dos centros */
  sobreposicaoFunda: 0.002,
  /**
   * Distância mínima (m) no cálculo do campo entre os pedacinhos de dois
   * ímãs: mais perto que isso, a força para de crescer (nunca é infinita).
   */
  distanciaMinima: 0.004,
};

/** Tamanho dos pedacinhos (dipolos) em que a ferradura é dividida (m). */
const PEDACINHO = 0.01;

/**
 * Pontos e pesos de Gauss–Legendre (4 pontos, em −1…1): onde ficam as
 * pedacinhos de polo de cada face de uma barra, ao longo da largura.
 */
const GAUSS = [
  [-0.8611363115940526, 0.34785484513745385],
  [-0.33998104358485626, 0.6521451548774457],
  [0.33998104358485626, 0.6521451548774457],
  [0.8611363115940526, 0.34785484513745385],
];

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
 * Polígonos convexos que cobrem o ímã, no referencial dele:
 * [{ pts: [{x, y}], normais: [{x, y}], centro: {x, y}, raio }], com os
 * vértices em sentido anti-horário e as normais das arestas para fora.
 */
function formasDoIma(ima) {
  const poligonos = [];
  if (ima.tipo === 'ferradura') {
    // quadriláteros ao longo da linha central: as pernas retas e a curva
    // em trechos curtos
    const t = trechoDaFerradura(ima);
    const o = ima.origem ?? { x: 0, y: 0 };
    const arco = Math.PI * FERRADURA.braco;
    const quebras = [PERNA_FERRADURA, PERNA_FERRADURA + arco];
    const us = [t.u0];
    for (let u = t.u0; u < t.u1 - 1e-12; ) {
      const proxima = quebras.find((q) => q > u + 1e-12) ?? Infinity;
      const naCurva = u >= quebras[0] - 1e-12 && u < quebras[1] - 1e-12;
      u = Math.min(t.u1, proxima, naCurva ? u + arco / 10 : Infinity);
      us.push(u);
    }
    const ponto = (u, w) => {
      const p = pontoDaFerradura(u, w);
      return { x: p.x - o.x, y: p.y - o.y };
    };
    for (let k = 0; k + 1 < us.length; k++) {
      const [a, b] = [us[k], us[k + 1]];
      if (b - a < 1e-9) continue;
      poligonos.push([ponto(a, t.w0), ponto(b, t.w0), ponto(b, t.w1), ponto(a, t.w1)]);
    }
  } else {
    let pts = contornoLocal(ima, 0);
    if (ima.tipo === 'disco' && ima.metade === undefined) pts = pts.filter((_, k) => k % 2 === 0);
    poligonos.push(pts);
  }
  return poligonos.map(prepararPoligono);
}

/** Põe o polígono no sentido anti-horário e calcula normais, centro e raio. */
function prepararPoligono(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  const p = area < 0 ? [...pts].reverse() : [...pts];
  const normais = p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.y - a.y) / l, y: -(b.x - a.x) / l };
  });
  const centro = { x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length };
  const raio = Math.max(...p.map((q) => Math.hypot(q.x - centro.x, q.y - centro.y)));
  return { pts: p, normais, centro, raio };
}

/**
 * Corpo de um ímã, no referencial dele (relativo ao ponto x, y, sem
 * girar), para o momento magnético 1 A·m² (dipolos e polos são
 * multiplicados pelo momento do ímã):
 *  - dipolos: [{ x, y, mx, my }] e eps (m, a suavização);
 *  - polos: [{ x, y, q }] (só a barra: pedacinhos dos polos das faces N e S);
 *  - centro: centro de massa; fracao: do volume do ímã inteiro;
 *  - giro: raio de giração (m), I = massa · giro²;
 *  - formas: polígonos convexos que cobrem o ímã (para as colisões).
 */
export function corpoDoIma(ima) {
  const chave = chaveDaForma(ima);
  let c = corpos.get(chave);
  if (c) return c;
  const dipolos = [];
  const polos = [];
  let eps = 0;
  if (ima.tipo === 'barra') {
    // intensidade do polo de cada face: M·área = m/L (+ no N, − no S), repartida entre
    // os pontos de Gauss ao longo da largura: Σ q·r = m
    const L = comprimentoDaBarra(ima);
    const W = larguraDaBarra(ima);
    for (const lado of [1, -1]) {
      for (const [t, peso] of GAUSS) polos.push({ x: (lado * L) / 2, y: (t * W) / 2, q: (lado * peso) / (2 * L) });
    }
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
  const formas = formasDoIma(ima);
  eps = Math.max(eps, MESA.distanciaMinima);
  c = { dipolos, polos, eps, centro, giro, formas, fracao: fracaoDoVolume(ima) };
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

/** Os pedacinhos dos polos das faces do ímã no mundo: [{ x, y, q }] (só a barra). */
export function polosNoMundo(ima) {
  const corpo = corpoDoIma(ima);
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return corpo.polos.map((d) => ({
    x: ima.x + d.x * c - d.y * s,
    y: ima.y + d.x * s + d.y * c,
    q: ima.momento * d.q,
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
 * Campo (T) da barra `p` (de prismasDoIma) que age sobre outro ímã no
 * ponto (x, y): só μ0·H, sem o μ0·M de dentro do ímã. Um ponto que, por
 * arredondamento ou numa leve sobreposição, caiu dentro da barra é levado
 * para a superfície mais próxima, do lado de fora (onde o outro ímã está).
 */
function campoDaBarraSobre(p, x, y) {
  const dx = x - p.x;
  const dy = y - p.y;
  const xl = dx * p.ux + dy * p.uy;
  const yl = -dx * p.uy + dy * p.ux;
  const fx = p.a - Math.abs(xl);
  const fy = p.b - Math.abs(yl);
  if (fx > 0 && fy > 0) {
    // dentro: sai pelo lado mais próximo
    let nx = xl;
    let ny = yl;
    if (fx < fy) nx = Math.sign(xl || 1) * p.a;
    else ny = Math.sign(yl || 1) * p.b;
    x = p.x + nx * p.ux - ny * p.uy;
    y = p.y + nx * p.uy + ny * p.ux;
  }
  const saida = { bx: 0, by: 0 };
  somarPrisma(p, x, y, saida, false);
  return saida;
}

/**
 * Força e torque (em volta do centro de massa) sobre os dipolos e as
 * polos de um ímã, num campo `campo(x, y)`. Devolve { fx, fy, tau,
 * rigidez }, em que rigidez (N·m/rad) é quanto o torque muda, no máximo,
 * por radiano de giro.
 */
function forcaNoCampo(dados, campo) {
  const r = { fx: 0, fy: 0, tau: 0, rigidez: 0 };
  const cm = dados.cm;
  for (const a of dados.dipolos) {
    // F = ∇(m·B) numericamente, τ = m × B
    const mB = (x, y) => {
      const b = campo(x, y);
      return a.mx * b.bx + a.my * b.by;
    };
    const f = {
      fx: (mB(a.x + H, a.y) - mB(a.x - H, a.y)) / (2 * H),
      fy: (mB(a.x, a.y + H) - mB(a.x, a.y - H)) / (2 * H),
    };
    const B = campo(a.x, a.y);
    r.fx += f.fx;
    r.fy += f.fy;
    r.tau += torqueDoCampo(a, B) + cruz(a.x - cm.x, a.y - cm.y, f);
    r.rigidez += Math.hypot(a.mx, a.my) * Math.hypot(B.bx, B.by);
  }
  for (const c of dados.polos) {
    // F = q·B (o polo é empurrado ao longo do campo: N a favor, S contra)
    const B = campo(c.x, c.y);
    const f = { fx: c.q * B.bx, fy: c.q * B.by };
    r.fx += f.fx;
    r.fy += f.fy;
    r.tau += cruz(c.x - cm.x, c.y - cm.y, f);
    r.rigidez += Math.abs(c.q) * Math.hypot(c.x - cm.x, c.y - cm.y) * Math.hypot(B.bx, B.by);
  }
  return r;
}

/**
 * Forças e torques magnéticos em cada ímã da lista.
 * `campoExterno(x, y)`: campo (T) das fontes fixas (correntes), ou null.
 * Devolve { porIma: Map(ima → { fx, fy, tau, rigidez, fxExterno, fyExterno }), pares: [{ a, b, fx, fy, radial }] },
 * (fxExterno, fyExterno: só a parte da força que vem das correntes),
 * em que (fx, fy) nos pares é a força de a sobre b e radial > 0 quer dizer
 * repulsão (a força empurra b para longe de a).
 *
 * Cada par é calculado uma vez só:
 *  - se um dos dois é uma barra, o outro sente o campo exato dela (o
 *    mesmo das bússolas); com duas barras, a de menor id faz o campo. A
 *    barra recebe a força oposta (3ª lei) e o torque que deixa o momento
 *    angular do par constante: τ_B = −τ_A − (c_A − c_B) × F_A;
 *  - entre discos e ferraduras, os pares de dipolos suavizados.
 */
export function calcularForcas(imas, campoExterno = null) {
  const lista = imas.filter(ehImaMovel);
  const dados = lista.map((ima) => {
    const dipolos = dipolosNoMundo(ima);
    // campo (das outras fontes) em cada dipolo, para a "mola magnética"
    return {
      ima,
      dipolos,
      polos: polosNoMundo(ima),
      prisma: prismasDoIma(ima)[0] ?? null,
      cm: centroDeMassa(ima),
      campo: dipolos.map(() => ({ bx: 0, by: 0 })),
    };
  });
  const porIma = new Map(lista.map((ima) => [ima, { fx: 0, fy: 0, tau: 0, rigidez: 0, fxExterno: 0, fyExterno: 0 }]));
  const pares = [];
  for (let i = 0; i < dados.length; i++) {
    const A = dados[i];
    const fa = porIma.get(A.ima);
    // (j > i: um ímã nunca age sobre si mesmo)
    for (let j = i + 1; j < dados.length; j++) {
      const B = dados[j];
      const fb = porIma.get(B.ima);
      let px = 0; // força de A sobre B (soma)
      let py = 0;
      if (A.prisma || B.prisma) {
        // a barra que faz o campo (S) e o ímã que o sente (E)
        const aFaz = A.prisma && (!B.prisma || A.ima.id <= B.ima.id);
        const [S, E] = aFaz ? [A, B] : [B, A];
        const fS = porIma.get(S.ima);
        const fE = porIma.get(E.ima);
        const r = forcaNoCampo(E, (x, y) => campoDaBarraSobre(S.prisma, x, y));
        fE.fx += r.fx;
        fE.fy += r.fy;
        fE.tau += r.tau;
        fS.fx -= r.fx;
        fS.fy -= r.fy;
        fS.tau += -r.tau - cruz(E.cm.x - S.cm.x, E.cm.y - S.cm.y, r);
        // a "mola magnética" do par vale para os dois (m_A·B_B ≈ m_B·B_A)
        fE.rigidez += r.rigidez;
        fS.rigidez += r.rigidez;
        px = aFaz ? r.fx : -r.fx;
        py = aFaz ? r.fy : -r.fy;
      } else {
        A.dipolos.forEach((a, ka) => {
          B.dipolos.forEach((b, kb) => {
            const eps = Math.max(a.eps, b.eps);
            const f = forcaEntreDipolos(b, a, eps); // de a sobre b
            // 3ª lei: em a, a força oposta
            fb.fx += f.fx;
            fb.fy += f.fy;
            fa.fx -= f.fx;
            fa.fy -= f.fy;
            px += f.fx;
            py += f.fy;
            const emB = campoDipoloSuave(a, b.x, b.y, eps);
            const emA = campoDipoloSuave(b, a.x, a.y, eps);
            somar(B.campo[kb], emB);
            somar(A.campo[ka], emA);
            fb.tau += torqueDoCampo(b, emB) + cruz(b.x - B.cm.x, b.y - B.cm.y, f);
            fa.tau += torqueDoCampo(a, emA) + cruz(a.x - A.cm.x, a.y - A.cm.y, { fx: -f.fx, fy: -f.fy });
          });
        });
      }
      const dx = B.cm.x - A.cm.x;
      const dy = B.cm.y - A.cm.y;
      const d = Math.hypot(dx, dy) || 1;
      pares.push({ a: A.ima, b: B.ima, fx: px, fy: py, radial: (px * dx + py * dy) / d });
    }
    if (campoExterno) {
      // correntes (fixas): F = ∇(m·B) e τ = m × B nos dipolos, F = q·B nos polos
      const r = forcaNoCampo(A, campoExterno);
      fa.fx += r.fx;
      fa.fy += r.fy;
      fa.fxExterno += r.fx;
      fa.fyExterno += r.fy;
      fa.tau += r.tau;
      fa.rigidez += r.rigidez;
    }
  }
  // rigidez do giro (N·m/rad) dos pares de dipolos: o torque m × B muda,
  // no máximo, m·|B| por radiano; é o que diz quão forte deve ser o freio
  for (const A of dados) {
    porIma.get(A.ima).rigidez += A.dipolos.reduce(
      (soma, a, k) => soma + Math.hypot(a.mx, a.my) * Math.hypot(A.campo[k].bx, A.campo[k].by),
      0,
    );
  }
  return { porIma, pares };
}

function somar(total, b) {
  total.bx += b.bx;
  total.by += b.by;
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
    if (!mov.has(ima.id)) mov.set(ima.id, { vx: 0, vy: 0, w: 0, quieto: 0 });
    const v = mov.get(ima.id);
    if (!posicaoValida(ima) || !velocidadeValida(v)) {
      avisar('um ímã chegou com posição ou velocidade inválida e voltou à última posição válida.');
      restaurar(ima, v);
    } else guardar(ima);
  }
  for (const ima of lista) if (presos.has(ima)) mov.get(ima.id).dormindo = null; // na mão: acordado
  const algumMovendo = () => lista.some((ima) => !presos.has(ima) && !devagar(mov.get(ima.id)));
  // passo de tempo nulo (dois quadros no mesmo instante) ou inválido: nada a fazer
  if (!(dt > 0) || !finito(dt)) {
    return { movendo: algumMovendo(), forcas: calcularForcas(lista, opcoes.campoExterno ?? null) };
  }
  const n = numeroDePassos(lista, mov, presos, dt);
  const h = dt / n;
  let forcas = null;
  for (let k = 0; k < n; k++) {
    forcas = calcularForcas(lista, opcoes.campoExterno ?? null);
    const invalidas = lista.filter((ima) => {
      const f = forcas.porIma.get(ima);
      return !finito(f.fx, f.fy, f.tau, f.rigidez);
    });
    if (invalidas.length) return descartar(lista, mov, 'uma força deu um valor inválido; o passo foi descartado.');
    acordar(lista, mov, presos, forcas);
    // presos e adormecidos não se movem (para os outros, são como paredes)
    const fixos = new Set(lista.filter((ima) => presos.has(ima) || mov.get(ima.id).dormindo));
    for (const ima of lista) {
      const v = mov.get(ima.id);
      if (fixos.has(ima)) {
        v.vx = 0;
        v.vy = 0;
        v.w = 0;
        continue;
      }
      acelerar(ima, v, forcas.porIma.get(ima), h);
    }
    resolverColisoes(lista, mov, fixos, h);
    for (const ima of lista) {
      if (fixos.has(ima)) continue;
      const v = mov.get(ima.id);
      atritoDaMesa(ima, v, forcas.porIma.get(ima), h);
      limitarVelocidade(v);
      mover(ima, v, h);
    }
    separarSobrepostos(lista, fixos);
    if (opcoes.limites) manterNaMesa(lista, mov, opcoes.limites);
    if (lista.some((ima) => !posicaoValida(ima) || !velocidadeValida(mov.get(ima.id)))) {
      return descartar(lista, mov, 'uma posição ou velocidade deu um valor inválido; o passo foi descartado.');
    }
    for (const ima of lista) guardar(ima);
  }
  // assentar: devagar por um instante, o ímã para; quase sem sair do lugar
  // por meio segundo, ele dorme (fica parado até algo mudar)
  for (const ima of lista) {
    const v = mov.get(ima.id);
    v.quieto = devagar(v) ? (v.quieto ?? 0) + dt : 0;
    if (v.quieto >= MESA.tempoParaAssentar) {
      v.vx = 0;
      v.vy = 0;
      v.w = 0;
    }
    if (presos.has(ima) || v.dormindo) {
      v.ancora = null;
      continue;
    }
    if (!v.ancora) v.ancora = { x: ima.x, y: ima.y, angulo: ima.angulo, t: 0 };
    v.ancora.t += dt;
    if (v.ancora.t < MESA.janelaSono) continue;
    const andou = Math.hypot(ima.x - v.ancora.x, ima.y - v.ancora.y);
    const girou = Math.abs(ima.angulo - v.ancora.angulo);
    if (andou < MESA.deslocamentoSono && girou < MESA.giroSono) {
      const f = forcas.porIma.get(ima);
      v.dormindo = { fx: f.fx, fy: f.fy, tau: f.tau };
      v.vx = 0;
      v.vy = 0;
      v.w = 0;
    }
    v.ancora = null;
  }
  return { movendo: algumMovendo(), forcas };
}

/**
 * Acorda os ímãs adormecidos quando a força ou o torque sobre eles mudou
 * (um ímã chegou perto, foi arrastado, removido, mudou de força...) ou
 * quando um ímã em movimento (ou na mão) encosta neles.
 */
function acordar(lista, mov, presos, forcas) {
  const acordados = () => lista.filter((ima) => !mov.get(ima.id).dormindo);
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const ima of lista) {
      const v = mov.get(ima.id);
      if (!v.dormindo) continue;
      const f = forcas.porIma.get(ima);
      const atrito = MESA.atrito * MESA.g * massaDoIma(ima);
      const d = v.dormindo;
      const forcaMudou =
        Math.hypot(f.fx - d.fx, f.fy - d.fy) > MESA.acordarAtrito * atrito + MESA.acordarFracao * Math.hypot(d.fx, d.fy);
      const torqueMudou =
        Math.abs(f.tau - d.tau) >
        MESA.acordarAtrito * atrito * corpoDoIma(ima).giro + MESA.acordarFracao * Math.abs(d.tau);
      const esbarrou = acordados().some((outro) => {
        if (outro === ima) return false;
        const w = mov.get(outro.id);
        // só um esbarrão de verdade (não o leve tremor de um vizinho encostado)
        const rapido = Math.hypot(w.vx, w.vy) > 5 * MESA.velocidadeParado || Math.abs(w.w) > 5 * MESA.giroParado;
        if (!presos.has(outro) && !rapido) return false;
        return contatosEntre(ima, outro).length > 0;
      });
      if (forcaMudou || torqueMudou || esbarrou) {
        v.dormindo = null;
        v.quieto = 0;
        mudou = true; // quem acordou pode acordar os vizinhos
      }
    }
  }
}

/** Velocidade e giro abaixo do limite de "parado"? */
function devagar(v) {
  return Math.hypot(v.vx, v.vy) <= MESA.velocidadeParado && Math.abs(v.w) <= MESA.giroParado;
}

/**
 * Quantos passos para avançar `dt`: passos menores com ímãs próximos uns
 * dos outros, e o bastante para nenhum ímã girar ou andar demais num passo.
 */
function numeroDePassos(lista, mov, presos, dt) {
  const livres = lista.filter((ima) => !presos.has(ima));
  let perto = false;
  for (let i = 0; i < lista.length && !perto; i++) {
    for (let j = i + 1; j < lista.length && !perto; j++) perto = distanciaEntre(lista[i], lista[j]) < 0.005;
  }
  const vMax = Math.max(0, ...livres.map((ima) => Math.hypot(mov.get(ima.id).vx, mov.get(ima.id).vy)));
  const wMax = Math.max(0, ...livres.map((ima) => Math.abs(mov.get(ima.id).w)));
  const n = Math.max(
    Math.ceil(dt / (perto ? MESA.passoPerto : MESA.passo)),
    Math.ceil((wMax * dt) / MESA.giroPorPasso),
    Math.ceil((vMax * dt) / MESA.deslocamentoPorPasso),
  );
  return Math.min(MESA.passosMaximos, Math.max(1, n));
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

/** Momento de inércia (kg·m²) de um ímã ou pedaço. */
function inercia(ima) {
  const giro = corpoDoIma(ima).giro;
  return massaDoIma(ima) * giro * giro;
}

/**
 * Muda a velocidade de um ímã livre pela força e pelo torque magnéticos.
 * Só a parte da força que vem das correntes tem a aceleração limitada (os
 * fios fixos podem dar puxões fortes): a força entre dois ímãs fica igual
 * e oposta nos dois (3ª lei), senão um par grudado giraria sozinho.
 */
function acelerar(ima, v, f, h) {
  const m = massaDoIma(ima);
  let ax = (f.fxExterno ?? 0) / m;
  let ay = (f.fyExterno ?? 0) / m;
  const a = Math.hypot(ax, ay);
  if (a > MESA.aceleracaoMaxima) {
    ax *= MESA.aceleracaoMaxima / a;
    ay *= MESA.aceleracaoMaxima / a;
  }
  ax += (f.fx - (f.fxExterno ?? 0)) / m;
  ay += (f.fy - (f.fyExterno ?? 0)) / m;
  v.vx += ax * h;
  v.vy += ay * h;
  v.w += (f.tau / inercia(ima)) * h;
  limitarVelocidade(v);
}

/**
 * Atrito com a mesa, depois dos contatos (sobre o movimento de verdade):
 * diminui a velocidade num valor fixo a cada passo, sem inverter o
 * sentido. Uma força menor que o atrito (F < μ·m·g) não consegue tirar o
 * ímã do lugar. O amortecimento faz o movimento acabar de vez; no giro,
 * ele acompanha a rigidez da "mola magnética" k (ω0 = √(k/I)), para o
 * ímã se alinhar sem ficar balançando: taxa 2·ζ·ω0.
 */
function atritoDaMesa(ima, v, f, h) {
  const giro = corpoDoIma(ima).giro;
  reduzir(v, 'vx', 'vy', MESA.atrito * MESA.g * h);
  // o atrito age, em média, a uma distância igual ao raio de giração
  const freio = ((MESA.atrito * MESA.g) / giro) * h;
  v.w = Math.abs(v.w) <= freio ? 0 : v.w - Math.sign(v.w) * freio;
  const amortecer = Math.exp(-h / MESA.amortecimento);
  v.vx *= amortecer;
  v.vy *= amortecer;
  const omega0 = Math.sqrt(Math.max(0, f?.rigidez ?? 0) / inercia(ima));
  v.w *= amortecer * Math.exp(-2 * MESA.amortecimentoGiro * omega0 * h);
}

/** Move o centro de massa e gira o ímã em volta dele. */
function mover(ima, v, h) {
  deslocar(ima, v.vx * h, v.vy * h, v.w * h);
}

/** Desloca o centro de massa em (dx, dy) e gira o ímã de `da` em volta dele. */
function deslocar(ima, dx, dy, da) {
  const corpo = corpoDoIma(ima);
  const cm = centroDeMassa(ima);
  ima.angulo += da;
  const novo = noMundo({ x: 0, y: 0, angulo: ima.angulo }, corpo.centro);
  ima.x = cm.x + dx - novo.x;
  ima.y = cm.y + dy - novo.y;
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

// ---- Colisões: polígonos convexos com orientação ----

/** Os polígonos do ímã no mundo (vértices, normais, centro e raio). */
export function formasNoMundo(ima) {
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  const girar = (p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c });
  const mundo = (p) => {
    const q = girar(p);
    return { x: ima.x + q.x, y: ima.y + q.y };
  };
  return corpoDoIma(ima).formas.map((f) => ({
    pts: f.pts.map(mundo),
    normais: f.normais.map(girar),
    centro: mundo(f.centro),
    raio: f.raio,
  }));
}

/** Todos os vértices do ímã, no mundo. */
export function verticesNoMundo(ima) {
  return formasNoMundo(ima).flatMap((f) => f.pts);
}

/**
 * A aresta de A que mais separa B: { s, i }, com s a separação (m;
 * negativa = sobreposição) ao longo da normal da aresta i.
 */
function maiorSeparacao(A, B) {
  let melhor = { s: -Infinity, i: 0 };
  A.normais.forEach((n, i) => {
    const v = A.pts[i];
    let menor = Infinity;
    for (const q of B.pts) menor = Math.min(menor, n.x * (q.x - v.x) + n.y * (q.y - v.y));
    if (menor > melhor.s) melhor = { s: menor, i };
  });
  return melhor;
}

/** Recorta o segmento [p, q] ao lado n·x ≤ c do plano. */
function recortar(seg, n, c) {
  const d = seg.map((p) => n.x * p.x + n.y * p.y - c);
  const saida = seg.filter((_, k) => d[k] <= 0);
  if (d[0] * d[1] < 0) {
    const t = d[0] / (d[0] - d[1]);
    saida.push({ x: seg[0].x + t * (seg[1].x - seg[0].x), y: seg[0].y + t * (seg[1].y - seg[0].y) });
  }
  return saida;
}

/**
 * Contato entre dois polígonos convexos (teorema do eixo separador e
 * recorte da aresta incidente): até dois pontos, com a normal de A para B.
 */
function contatoDePoligonos(A, B, margem) {
  const sa = maiorSeparacao(A, B);
  if (sa.s > margem) return [];
  const sb = maiorSeparacao(B, A);
  if (sb.s > margem) return [];
  const usarB = sb.s > 0.98 * sa.s + 1e-6;
  const ref = usarB ? B : A;
  const inc = usarB ? A : B;
  const i = usarB ? sb.i : sa.i;
  const n = ref.normais[i];
  const v1 = ref.pts[i];
  const v2 = ref.pts[(i + 1) % ref.pts.length];
  // aresta incidente: a mais "de frente" para a aresta de referência
  let k = 0;
  let menor = Infinity;
  inc.normais.forEach((m, j) => {
    const d = m.x * n.x + m.y * n.y;
    if (d < menor) {
      menor = d;
      k = j;
    }
  });
  let seg = [inc.pts[k], inc.pts[(k + 1) % inc.pts.length]];
  const l = Math.hypot(v2.x - v1.x, v2.y - v1.y) || 1;
  const t = { x: (v2.x - v1.x) / l, y: (v2.y - v1.y) / l };
  seg = recortar(seg, { x: -t.x, y: -t.y }, -(t.x * v1.x + t.y * v1.y));
  if (seg.length < 2) return [];
  seg = recortar(seg, t, t.x * v2.x + t.y * v2.y);
  if (seg.length < 2) return [];
  const sinal = usarB ? -1 : 1; // normal sempre de A para B
  const contatos = [];
  for (const p of seg) {
    const sep = n.x * (p.x - v1.x) + n.y * (p.y - v1.y);
    if (sep > margem) continue;
    // o ponto fica no meio do caminho entre as duas superfícies
    contatos.push({ x: p.x - (n.x * sep) / 2, y: p.y - (n.y * sep) / 2, nx: sinal * n.x, ny: sinal * n.y, prof: -sep });
  }
  return contatos;
}

/**
 * Pontos de contato entre dois ímãs: [{ x, y, nx, ny, prof }], com a
 * normal de a para b e a profundidade (m) da sobreposição (negativa: ainda
 * há uma pequena distância, menor que a margem de contato).
 */
export function contatosEntre(a, b, margem = MESA.margemContato) {
  const ca = centroDeMassa(a);
  const cb = centroDeMassa(b);
  if (Math.hypot(cb.x - ca.x, cb.y - ca.y) > raioEnvolvente(a) + raioEnvolvente(b) + 0.03 + margem) return [];
  const fa = formasNoMundo(a);
  const fb = formasNoMundo(b);
  const contatos = [];
  for (const A of fa) {
    for (const B of fb) {
      if (Math.hypot(B.centro.x - A.centro.x, B.centro.y - A.centro.y) > A.raio + B.raio + margem) continue;
      contatos.push(...contatoDePoligonos(A, B, margem));
    }
  }
  return contatos;
}

/** Distância (m) entre dois ímãs (negativa se sobrepostos), até 1 cm. */
function distanciaEntre(a, b) {
  const c = contatosEntre(a, b, 0.01);
  return c.length ? -Math.max(...c.map((p) => p.prof)) : Infinity;
}

/**
 * Sobreposição (m) entre dois ímãs: a maior profundidade dos contatos
 * (0 se não se tocam).
 */
export function sobreposicaoEntre(a, b) {
  return Math.max(0, ...contatosEntre(a, b, 0).map((c) => c.prof));
}

/**
 * Os ímãs não se atravessam. Em cada contato, um impulso (empurrão
 * instantâneo) igual e oposto nos dois ímãs anula a velocidade de
 * aproximação (choque sem quique); se ainda há uma pequena distância, a
 * aproximação só pode fechá-la. O atrito no contato segura o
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
        // velocidade normal mínima: sem sobreposição, pode fechar a distância
        // que falta; com sobreposição, só não pode afundar mais (a separação
        // é feita nas posições, sem dar velocidade)
        c.alvo = c.prof < 0 ? c.prof / h : 0;
        c.jn = 0;
        c.jt = 0;
      }
      pares.push({ va: mov.get(A.id), vb: mov.get(B.id), ia, ib, contatos });
    }
  }
  for (let iter = 0; iter < 10; iter++) {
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

/**
 * Desfaz sobreposições mexendo só nas posições (não nas velocidades), um
 * pouco a cada passo: os ímãs se separam suavemente, sem ganhar energia.
 */
function separarSobrepostos(lista, presos) {
  for (let iter = 0; iter < 4; iter++) {
    let pior = 0;
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        const A = lista[i];
        const B = lista[j];
        const ia = inversos(A, presos);
        const ib = inversos(B, presos);
        if (ia.m + ib.m === 0) continue;
        const contatos = contatosEntre(A, B, 0);
        const funda = Math.max(0, ...contatos.map((c) => c.prof));
        if (funda > MESA.sobreposicaoFunda) {
          // muito sobrepostos (um largado sobre o outro): as normais dos
          // contatos não são confiáveis; afasta os dois pela linha dos centros
          pior = Math.max(pior, funda);
          const cA = centroDeMassa(A);
          const cB = centroDeMassa(B);
          let dx = cB.x - cA.x;
          let dy = cB.y - cA.y;
          const d = Math.hypot(dx, dy);
          [dx, dy] = d > 1e-9 ? [dx / d, dy / d] : [1, 0];
          const passo = MESA.correcaoMaxima / (ia.m + ib.m);
          deslocar(A, -dx * passo * ia.m, -dy * passo * ia.m, 0);
          deslocar(B, dx * passo * ib.m, dy * passo * ib.m, 0);
          continue;
        }
        for (const c of contatos) {
          const C = c.prof - MESA.folgaContato;
          if (C <= 0) continue;
          pior = Math.max(pior, C);
          const cA = centroDeMassa(A);
          const cB = centroDeMassa(B);
          const rnA = (c.x - cA.x) * c.ny - (c.y - cA.y) * c.nx;
          const rnB = (c.x - cB.x) * c.ny - (c.y - cB.y) * c.nx;
          const k = ia.m + ib.m + ia.i * rnA * rnA + ib.i * rnB * rnB;
          const P = Math.min(MESA.correcaoMaxima, 0.5 * C) / k;
          deslocar(A, -c.nx * P * ia.m, -c.ny * P * ia.m, -ia.i * rnA * P);
          deslocar(B, c.nx * P * ib.m, c.ny * P * ib.m, ib.i * rnB * P);
        }
      }
    }
    if (pior <= 0) break;
  }
}

/** Inversos da massa e do momento de inércia (0 se o ímã está preso). */
function inversos(ima, presos) {
  if (presos.has(ima)) return { m: 0, i: 0 };
  return { m: 1 / massaDoIma(ima), i: 1 / inercia(ima) };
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
    let xmin = Infinity;
    let xmax = -Infinity;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const p of verticesNoMundo(ima)) {
      xmin = Math.min(xmin, p.x);
      xmax = Math.max(xmax, p.x);
      ymin = Math.min(ymin, p.y);
      ymax = Math.max(ymax, p.y);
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
