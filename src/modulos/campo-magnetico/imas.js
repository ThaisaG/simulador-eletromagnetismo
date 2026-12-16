/**
 * Tipos de ímã: barra, ferradura e disco.
 *
 * Cada ímã é descrito por { id, tipo, x, y, angulo, momento }:
 *  - (x, y): posição do centro de referência, em metros;
 *  - angulo: direção (rad) do "eixo" do ímã:
 *      barra e disco → do polo Sul para o polo Norte;
 *      ferradura     → direção para onde a abertura está virada;
 *  - momento: "força" do ímã (momento magnético), em A·m²;
 *  - pedaços de um ímã quebrado (ver quebrar.js) têm campos a mais:
 *      barra     → fracao (do comprimento) e fracaoLargura (da largura);
 *      disco     → metade: direção (rad, no referencial do ímã) do lado
 *                  curvo da metade do disco;
 *      ferradura → trecho { u0, u1, w0, w1 }: o pedaço vai de u0 a u1 ao
 *                  longo da linha central da ferradura (a partir da ponta
 *                  Norte) e de w0 a w1 na espessura (w > 0: para fora);
 *    e também grupo (o ímã original) e origem: onde fica o ponto (x, y)
 *    do pedaço no referencial do ímã original.
 *
 * Para calcular o campo (o mesmo modelo nas linhas, bússolas, gaussímetro
 * e nas forças entre ímãs, ver interacao.js):
 *  - barra (ou pedaço de barra): um prisma uniformemente magnetizado, de
 *    tamanho finito. A magnetização uniforme equivale a "cargas
 *    magnéticas" espalhadas por igual nas faces N e S; o campo dessas
 *    faces tem fórmula exata (somarPrisma, em fisica.js). Perto dos polos
 *    o campo é o de uma barra real de 8 cm; longe, o de um dipolo;
 *  - disco: um dipolo magnético pontual no centro (ver fisica.js);
 *  - ferradura: dois polos magnéticos nas pontas, Norte (+q) e Sul (−q).
 *    Um ímã fino magnetizado ao longo do seu comprimento (como uma barra
 *    dobrada em "U") produz exatamente esse campo. O momento magnético
 *    equivalente é m = q × (distância entre as pontas). Um pedaço da
 *    ferradura também é magnetizado ao longo do comprimento: tem um polo
 *    em cada face das pontas dele (Norte na face do lado da ponta Norte).
 */

export const TIPOS = {
  barra: { nome: 'Barra', nomeCompleto: 'Ímã em barra', momentoPadrao: 1 },
  ferradura: { nome: 'Ferradura', nomeCompleto: 'Ímã em ferradura', momentoPadrao: 1 },
  disco: { nome: 'Disco', nomeCompleto: 'Ímã em disco', momentoPadrao: 0.5 },
};

/** Dimensões, em metros. */
export const BARRA = {
  comprimento: 0.08,
  largura: 0.02,
  /** altura do ímã, fora do plano da mesa (só entra no cálculo do campo) */
  espessura: 0.01,
};
export const DISCO = { raio: 0.015 };
export const FERRADURA = {
  pontaX: 0.035, // x local das pontas (polos)
  curvaX: -0.015, // x local do centro da curva
  braco: 0.02, // distância do eixo à linha central de cada braço
  espessura: 0.016,
};

/** Comprimento (m) de um ímã em barra ou de um pedaço dele. */
export function comprimentoDaBarra(ima) {
  return BARRA.comprimento * (ima.fracao ?? 1);
}

/** Largura (m) de um ímã em barra ou de um pedaço dele. */
export function larguraDaBarra(ima) {
  return BARRA.largura * (ima.fracaoLargura ?? 1);
}

/** É um pedaço de um ímã quebrado? */
export function ehPedaco(ima) {
  return ima?.grupo !== undefined;
}

// ---- Geometria da ferradura, ao longo da linha central ----
/** Comprimento (m) de cada perna reta da ferradura. */
export const PERNA_FERRADURA = FERRADURA.pontaX - FERRADURA.curvaX;
/** Comprimento (m) da linha central: perna do N, curva e perna do S. */
export const COMPRIMENTO_FERRADURA = 2 * PERNA_FERRADURA + Math.PI * FERRADURA.braco;
/** O trecho da ferradura inteira. */
export const TRECHO_INTEIRO = Object.freeze({
  u0: 0,
  u1: COMPRIMENTO_FERRADURA,
  w0: -FERRADURA.espessura / 2,
  w1: FERRADURA.espessura / 2,
});

export function trechoDaFerradura(ima) {
  return ima.trecho ?? TRECHO_INTEIRO;
}

/**
 * Ponto da ferradura (no referencial da ferradura inteira) a uma
 * distância u da ponta Norte, ao longo da linha central, e afastado w
 * dela para fora. Devolve também a direção t em que u cresce (da ponta
 * Norte para a ponta Sul) e a normal n, para fora.
 */
export function pontoDaFerradura(u, w = 0) {
  const { pontaX, curvaX, braco } = FERRADURA;
  if (u <= PERNA_FERRADURA) {
    return { x: pontaX - u, y: -braco - w, tx: -1, ty: 0, nx: 0, ny: -1 };
  }
  const arco = Math.PI * braco;
  if (u >= PERNA_FERRADURA + arco) {
    const v = u - PERNA_FERRADURA - arco;
    return { x: curvaX + v, y: braco + w, tx: 1, ty: 0, nx: 0, ny: 1 };
  }
  const t = -Math.PI / 2 - (u - PERNA_FERRADURA) / braco;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return { x: curvaX + (braco + w) * c, y: (braco + w) * s, tx: s, ty: -c, nx: c, ny: s };
}

/** O contrário de pontoDaFerradura: { u, w } de um ponto local. */
export function posicaoNaFerradura(x, y) {
  const { pontaX, curvaX, braco } = FERRADURA;
  if (x >= curvaX) {
    return y < 0
      ? { u: pontaX - x, w: -y - braco }
      : { u: COMPRIMENTO_FERRADURA - (pontaX - x), w: y - braco };
  }
  const t = Math.atan2(y, x - curvaX);
  const alfa = t <= 0 ? -Math.PI / 2 - t : (3 * Math.PI) / 2 - t;
  return { u: PERNA_FERRADURA + braco * alfa, w: Math.hypot(x - curvaX, y) - braco };
}

/**
 * Pontos da linha central (deslocada w para fora) de u = ua até u = ub
 * (ua > ub vale: o caminho é percorrido ao contrário). Referencial da
 * ferradura inteira.
 */
export function caminhoDaFerradura(ua, ub, w = 0) {
  const quebras = [PERNA_FERRADURA, PERNA_FERRADURA + Math.PI * FERRADURA.braco];
  const passoArco = (Math.PI * FERRADURA.braco) / 32;
  const [a, b] = ua <= ub ? [ua, ub] : [ub, ua];
  const us = [a];
  let u = a;
  while (u < b) {
    const proxima = quebras.find((q) => q > u + 1e-12) ?? Infinity;
    const naCurva = u >= quebras[0] - 1e-12 && u < quebras[1] - 1e-12;
    u = Math.min(b, proxima, naCurva ? u + passoArco : Infinity);
    us.push(u);
  }
  if (ua > ub) us.reverse();
  return us.map((v) => pontoDaFerradura(v, w));
}

// ---- Metades do disco ----
/** Distância do centro do disco ao centro de massa de uma metade (m). */
export const CENTRO_MEIO_DISCO = (4 * DISCO.raio) / (3 * Math.PI);

/** Desloca um ponto do pedaço para o referencial do ímã original. */
function paraOriginal(ima, p) {
  const o = ima.origem;
  return o ? { x: p.x + o.x, y: p.y + o.y } : p;
}

let proximoId = 1;

export function criarIma(tipo, x = 0, y = 0, angulo = 0, momento) {
  if (!TIPOS[tipo]) throw new Error(`Tipo de ímã desconhecido: ${tipo}`);
  return {
    id: proximoId++,
    tipo,
    x,
    y,
    angulo,
    momento: momento ?? TIPOS[tipo].momentoPadrao,
  };
}

/** Coordenadas locais (no referencial do ímã) de um ponto do mundo. */
export function paraLocal(ima, x, y) {
  const dx = x - ima.x;
  const dy = y - ima.y;
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

/** Coordenadas do mundo de um ponto local do ímã. */
export function paraMundo(ima, xl, yl) {
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return { x: ima.x + xl * c - yl * s, y: ima.y + xl * s + yl * c };
}

/** Distância, à frente do centro, até onde fica a alça de girar (m). */
export function alcanceFrontal(ima) {
  if (ima.tipo === 'barra') return comprimentoDaBarra(ima) / 2;
  if (!ehPedaco(ima)) return ima.tipo === 'disco' ? DISCO.raio : FERRADURA.pontaX;
  return medidasDaForma(ima).frente;
}

/** Raio de um círculo que envolve todo o ímã (m). */
export function raioEnvolvente(ima) {
  if (ima.tipo === 'barra') return Math.hypot(comprimentoDaBarra(ima), larguraDaBarra(ima)) / 2;
  if (ima.tipo === 'disco' && !ehPedaco(ima)) return DISCO.raio;
  if (!ehPedaco(ima)) {
    const { pontaX, curvaX, braco, espessura } = FERRADURA;
    return Math.max(
      Math.hypot(pontaX, braco + espessura / 2),
      Math.abs(curvaX) + braco + espessura / 2,
    );
  }
  return medidasDaForma(ima).raio;
}

/** Texto que identifica a forma do ímã (para guardar cálculos já feitos). */
export function chaveDaForma(ima) {
  if (ima.tipo === 'barra') return `barra:${ima.fracao ?? 1}:${ima.fracaoLargura ?? 1}`;
  if (ima.tipo === 'disco') return `disco:${ima.metade ?? ''}:${ima.origem?.x ?? 0}:${ima.origem?.y ?? 0}`;
  const t = trechoDaFerradura(ima);
  return `ferradura:${t.u0}:${t.u1}:${t.w0}:${t.w1}:${ima.origem?.x ?? 0}:${ima.origem?.y ?? 0}`;
}

const medidasGuardadas = new Map();
/** Frente (maior x local) e raio envolvente de um pedaço, pelo contorno. */
function medidasDaForma(ima) {
  const chave = chaveDaForma(ima);
  let m = medidasGuardadas.get(chave);
  if (!m) {
    const pts = contornoLocal(ima, 0);
    m = {
      frente: Math.max(...pts.map((p) => p.x)),
      raio: Math.max(...pts.map((p) => Math.hypot(p.x, p.y))),
    };
    medidasGuardadas.set(chave, m);
  }
  return m;
}

/**
 * Dipolos (no referencial do mundo) que representam o ímã.
 * Devolve [{ x, y, mx, my }], com o momento em A·m².
 * Disco: um dipolo no centro. Metade de disco: um dipolo no centro de
 * massa da metade, que é o ponto (x, y) dela. A barra não usa dipolos
 * (ver prismasDoIma) e a ferradura usa polos (ver polosDoIma).
 */
export function dipolosDoIma(ima) {
  if (ima.tipo !== 'disco') return [];
  return [dipoloEquivalente(ima)];
}

/**
 * O dipolo pontual equivalente ao ímã visto de longe (barra ou disco), no
 * centro dele: { x, y, mx, my }. É a "curva teórica" do gráfico.
 */
export function dipoloEquivalente(ima) {
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return { x: ima.x, y: ima.y, mx: ima.momento * c, my: ima.momento * s };
}

/** Volume (m³) de uma barra ou de um pedaço dela. */
export function volumeDaBarra(ima) {
  return comprimentoDaBarra(ima) * larguraDaBarra(ima) * BARRA.espessura;
}

/**
 * Prismas (ímãs em barra) que representam o ímã, para somarPrisma
 * (fisica.js): [{ x, y, ux, uy, a, b, h, sigma }]. O pedaço de barra tem
 * a mesma magnetização M = m/V do ímã inteiro (o momento dele é
 * proporcional ao volume), só com outras medidas.
 */
export function prismasDoIma(ima) {
  if (ima.tipo !== 'barra') return [];
  return [
    {
      x: ima.x,
      y: ima.y,
      ux: Math.cos(ima.angulo),
      uy: Math.sin(ima.angulo),
      a: comprimentoDaBarra(ima) / 2,
      b: larguraDaBarra(ima) / 2,
      h: BARRA.espessura / 2,
      sigma: ima.momento / volumeDaBarra(ima),
    },
  ];
}

/** Distância entre os polos da ferradura (m). */
export const SEPARACAO_POLOS_FERRADURA = 2 * FERRADURA.braco;
/** Cada polo da ferradura é dividido em pontos ao longo da face da ponta,
 *  para o campo junto à ponta não ficar concentrado num só ponto. */
const DIVISOES_POLO = [-0.005, 0, 0.005];
/** Os polos ficam um pouco para dentro da face da ponta (m). Nas faces de
 *  um corte, não: ficam bem na face, para que dois pedaços encostados se
 *  cancelem ali (o N e o S novos ficam no mesmo lugar) e valham, juntos,
 *  a ferradura inteira. */
const RECUO_POLO = 0.003;

/**
 * Polos magnéticos (no referencial do mundo) que representam o ímã.
 * Devolve [{ x, y, q }], com q em A·m (q > 0: Norte; q < 0: Sul).
 *
 * A ferradura é magnetizada ao longo da linha central, da ponta Sul para
 * a ponta Norte. A "carga" de um polo é a magnetização vezes a área da
 * face: não depende do comprimento do pedaço. Um pedaço com uma fração
 * fu do comprimento e fw da espessura tem momento m·fu·fw (proporcional
 * ao tamanho) e polos de q = m·fw/d nas duas faces das pontas dele.
 */
export function polosDoIma(ima) {
  if (ima.tipo !== 'ferradura') return [];
  const t = trechoDaFerradura(ima);
  const fu = (t.u1 - t.u0) / COMPRIMENTO_FERRADURA;
  const fw = (t.w1 - t.w0) / FERRADURA.espessura;
  const q = ima.momento / (SEPARACAO_POLOS_FERRADURA * fu) / DIVISOES_POLO.length;
  const wc = (t.w0 + t.w1) / 2;
  const noMundo = (p) => {
    const o = ima.origem ?? { x: 0, y: 0 };
    return paraMundo(ima, p.x - o.x, p.y - o.y);
  };
  const polos = [];
  const recuoN = t.u0 === 0 ? RECUO_POLO : 0;
  const recuoS = t.u1 === COMPRIMENTO_FERRADURA ? RECUO_POLO : 0;
  for (const dy of DIVISOES_POLO) {
    const norte = noMundo(pontoDaFerradura(t.u0 + recuoN, wc - dy * fw));
    const sul = noMundo(pontoDaFerradura(t.u1 - recuoS, wc + dy * fw));
    polos.push({ x: norte.x, y: norte.y, q }, { x: sul.x, y: sul.y, q: -q });
  }
  return polos;
}

/**
 * Círculos de onde partem as linhas de campo de cada ímã (no mundo):
 *  - barra e disco: um círculo em volta do ímã (linhas que saem e entram);
 *  - ferradura: um círculo em volta de cada ponta (Norte: saem; Sul: entram).
 */
export function circulosDeLinhas(ima) {
  if (ima.tipo !== 'ferradura') {
    return [{ x: ima.x, y: ima.y, r: raioEnvolvente(ima) + 0.012, saindo: true, entrando: true }];
  }
  const t = trechoDaFerradura(ima);
  const r = (t.w1 - t.w0) / 2 + 0.004;
  const wc = (t.w0 + t.w1) / 2;
  const o = ima.origem ?? { x: 0, y: 0 };
  const pn = pontoDaFerradura(t.u0, wc);
  const ps = pontoDaFerradura(t.u1, wc);
  const n = paraMundo(ima, pn.x - o.x, pn.y - o.y);
  const s = paraMundo(ima, ps.x - o.x, ps.y - o.y);
  return [
    { x: n.x, y: n.y, r, saindo: true, entrando: false },
    { x: s.x, y: s.y, r, saindo: false, entrando: true },
  ];
}

/** Junta os dipolos, prismas e polos de todos os ímãs e o campo uniforme (Terra). */
export function montarFontes(imas, uniforme = null) {
  return {
    dipolos: imas.flatMap(dipolosDoIma),
    prismas: imas.flatMap(prismasDoIma),
    polos: imas.flatMap(polosDoIma),
    uniforme,
  };
}

/**
 * O ponto (x, y) do mundo está dentro do corpo do ímã?
 * `folga` (m) aumenta a área considerada (útil para toques na tela).
 */
export function contemPonto(ima, x, y, folga = 0) {
  const p = paraLocal(ima, x, y);
  if (ima.tipo === 'barra') {
    return (
      Math.abs(p.x) <= comprimentoDaBarra(ima) / 2 + folga &&
      Math.abs(p.y) <= larguraDaBarra(ima) / 2 + folga
    );
  }
  const q = paraOriginal(ima, p);
  if (ima.tipo === 'disco') {
    if (Math.hypot(q.x, q.y) > DISCO.raio + folga) return false;
    if (ima.metade === undefined) return true;
    // metade do disco: do lado curvo da linha do corte
    return q.x * Math.cos(ima.metade) + q.y * Math.sin(ima.metade) >= -folga;
  }
  // ferradura (ou pedaço): perto da linha central, entre as faces do trecho
  const t = trechoDaFerradura(ima);
  const { u, w } = posicaoNaFerradura(q.x, q.y);
  // na curva, u é medido na linha central: a folga, longe dela, vale menos u
  const naCurva = q.x < FERRADURA.curvaX;
  const fu = naCurva ? (folga * FERRADURA.braco) / Math.max(FERRADURA.braco + w, 1e-6) : folga;
  return u >= t.u0 - fu && u <= t.u1 + fu && w >= t.w0 - folga && w <= t.w1 + folga;
}

/**
 * Contorno do ímã (no referencial local), afastado `afastamento` metros
 * do corpo, como lista de pontos de um polígono fechado.
 */
export function contornoLocal(ima, afastamento) {
  const pts = [];
  if (ima.tipo === 'barra') {
    const a = comprimentoDaBarra(ima) / 2 + afastamento;
    const b = larguraDaBarra(ima) / 2 + afastamento;
    pts.push({ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b });
    return pts;
  }
  const o = ima.origem ?? { x: 0, y: 0 };
  const local = (p) => ({ x: p.x - o.x, y: p.y - o.y });
  if (ima.tipo === 'disco') {
    const r = DISCO.raio + afastamento;
    if (ima.metade === undefined) {
      for (let i = 0; i < 48; i++) {
        const t = (2 * Math.PI * i) / 48;
        pts.push({ x: r * Math.cos(t), y: r * Math.sin(t) });
      }
      return pts;
    }
    // metade: o arco e, atrás da linha do corte, as duas quinas
    const d = ima.metade;
    const recuo = { x: -afastamento * Math.cos(d), y: -afastamento * Math.sin(d) };
    for (let i = 0; i <= 24; i++) {
      const t = d - Math.PI / 2 + (Math.PI * i) / 24;
      pts.push(local({ x: r * Math.cos(t), y: r * Math.sin(t) }));
    }
    for (const t of [d + Math.PI / 2, d - Math.PI / 2]) {
      pts.push(local({ x: r * Math.cos(t) + recuo.x, y: r * Math.sin(t) + recuo.y }));
    }
    return pts;
  }
  // ferradura: lado de fora (w1) da face Norte do trecho até a face Sul,
  // e de volta pelo lado de dentro (w0); as faces ficam `afastamento` além
  const t = trechoDaFerradura(ima);
  const ponta = (p, sinal) => local({ x: p.x + sinal * afastamento * p.tx, y: p.y + sinal * afastamento * p.ty });
  const fora = caminhoDaFerradura(t.u0, t.u1, t.w1 + afastamento);
  const dentro = caminhoDaFerradura(t.u1, t.u0, t.w0 - afastamento);
  pts.push(ponta(fora[0], -1));
  pts.push(...fora.map(local));
  pts.push(ponta(fora[fora.length - 1], 1));
  pts.push(ponta(dentro[0], 1));
  pts.push(...dentro.map(local));
  pts.push(ponta(dentro[dentro.length - 1], -1));
  return pts;
}

/**
 * Amostra `n` pontos igualmente espaçados no contorno afastado do ímã,
 * com a normal apontando para fora. Coordenadas locais.
 * `forma`: o ímã (ou pedaço), ou só o tipo, para um ímã inteiro;
 * `comprimento` (m) vale só com o tipo 'barra'.
 */
export function amostrarContorno(forma, afastamento, n, comprimento) {
  const ima =
    typeof forma === 'string'
      ? { tipo: forma, ...(comprimento ? { fracao: comprimento / BARRA.comprimento } : {}) }
      : forma;
  const pol = contornoLocal(ima, afastamento);
  // área com sinal → orientação do polígono
  let area = 0;
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i];
    const b = pol[(i + 1) % pol.length];
    area += a.x * b.y - b.x * a.y;
  }
  const sinal = area > 0 ? 1 : -1;
  const arestas = pol
    .map((a, i) => {
      const b = pol[(i + 1) % pol.length];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      return { a, b, l };
    })
    .filter((e) => e.l > 1e-12);
  const total = arestas.reduce((s, e) => s + e.l, 0);
  const amostras = [];
  let k = 0;
  let acumulado = 0;
  for (let i = 0; i < n; i++) {
    const alvo = ((i + 0.5) * total) / n;
    while (k < arestas.length - 1 && acumulado + arestas[k].l < alvo) acumulado += arestas[k++].l;
    const e = arestas[k];
    const f = (alvo - acumulado) / e.l;
    const tx = (e.b.x - e.a.x) / e.l;
    const ty = (e.b.y - e.a.y) / e.l;
    amostras.push({
      x: e.a.x + f * (e.b.x - e.a.x),
      y: e.a.y + f * (e.b.y - e.a.y),
      nx: sinal * ty,
      ny: -sinal * tx,
      l: total / n,
    });
  }
  return amostras;
}
