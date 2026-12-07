/**
 * Tipos de ímã: barra, ferradura e disco.
 *
 * Cada ímã é descrito por { id, tipo, x, y, angulo, momento }:
 *  - (x, y): posição do centro de referência, em metros;
 *  - angulo: direção (rad) do "eixo" do ímã:
 *      barra e disco → do polo Sul para o polo Norte;
 *      ferradura     → direção para onde a abertura está virada;
 *  - momento: "força" do ímã (momento magnético), em A·m²;
 *  - fracao (só barra, opcional): fração do comprimento da barra inteira,
 *    para os pedaços de um ímã quebrado (ver quebrar.js). Sem ela, 1.
 *
 * Para calcular o campo:
 *  - barra e disco: um dipolo magnético pontual no centro (ver fisica.js);
 *  - ferradura: dois polos magnéticos nas pontas, Norte (+q) e Sul (−q).
 *    Um ímã fino magnetizado ao longo do seu comprimento (como uma barra
 *    dobrada em "U") produz exatamente esse campo. O momento magnético
 *    equivalente é m = q × (distância entre as pontas).
 */

export const TIPOS = {
  barra: { nome: 'Barra', nomeCompleto: 'Ímã em barra', momentoPadrao: 1 },
  ferradura: { nome: 'Ferradura', nomeCompleto: 'Ímã em ferradura', momentoPadrao: 1 },
  disco: { nome: 'Disco', nomeCompleto: 'Ímã em disco', momentoPadrao: 0.5 },
};

/** Dimensões, em metros. */
export const BARRA = { comprimento: 0.08, largura: 0.02 };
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
  if (ima.tipo === 'disco') return DISCO.raio;
  return FERRADURA.pontaX;
}

/** Raio de um círculo que envolve todo o ímã (m). */
export function raioEnvolvente(ima) {
  if (ima.tipo === 'barra') return Math.hypot(comprimentoDaBarra(ima), BARRA.largura) / 2;
  if (ima.tipo === 'disco') return DISCO.raio;
  const { pontaX, curvaX, braco, espessura } = FERRADURA;
  return Math.max(
    Math.hypot(pontaX, braco + espessura / 2),
    Math.abs(curvaX) + braco + espessura / 2,
  );
}

/**
 * Dipolos (no referencial do mundo) que representam o ímã.
 * Devolve [{ x, y, mx, my }], com o momento em A·m².
 */
export function dipolosDoIma(ima) {
  if (ima.tipo === 'ferradura') return [];
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return [{ x: ima.x, y: ima.y, mx: ima.momento * c, my: ima.momento * s }];
}

/** Distância entre os polos da ferradura (m). */
export const SEPARACAO_POLOS_FERRADURA = 2 * FERRADURA.braco;
/** Cada polo da ferradura é dividido em pontos ao longo da face da ponta,
 *  para o campo junto à ponta não ficar concentrado num só ponto. */
const DIVISOES_POLO = [-0.005, 0, 0.005];
/** Os polos ficam um pouco para dentro da face da ponta (m). */
const RECUO_POLO = 0.003;

/**
 * Polos magnéticos (no referencial do mundo) que representam o ímã.
 * Devolve [{ x, y, q }], com q em A·m (q > 0: Norte; q < 0: Sul).
 */
export function polosDoIma(ima) {
  if (ima.tipo !== 'ferradura') return [];
  const q = ima.momento / SEPARACAO_POLOS_FERRADURA / DIVISOES_POLO.length;
  const xl = FERRADURA.pontaX - RECUO_POLO;
  const polos = [];
  for (const dy of DIVISOES_POLO) {
    const norte = paraMundo(ima, xl, -FERRADURA.braco + dy);
    const sul = paraMundo(ima, xl, FERRADURA.braco + dy);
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
  const r = FERRADURA.espessura / 2 + 0.004;
  const n = paraMundo(ima, FERRADURA.pontaX, -FERRADURA.braco);
  const s = paraMundo(ima, FERRADURA.pontaX, FERRADURA.braco);
  return [
    { x: n.x, y: n.y, r, saindo: true, entrando: false },
    { x: s.x, y: s.y, r, saindo: false, entrando: true },
  ];
}

/** Junta os dipolos e polos de todos os ímãs e o campo uniforme (Terra). */
export function montarFontes(imas, uniforme = null) {
  return { dipolos: imas.flatMap(dipolosDoIma), polos: imas.flatMap(polosDoIma), uniforme };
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
      Math.abs(p.y) <= BARRA.largura / 2 + folga
    );
  }
  if (ima.tipo === 'disco') return Math.hypot(p.x, p.y) <= DISCO.raio + folga;
  // ferradura: dois braços retos (pontas retas) e uma curva em meia-volta
  const { pontaX, curvaX, braco, espessura } = FERRADURA;
  const meia = espessura / 2 + folga;
  if (p.x >= curvaX) {
    return p.x <= pontaX + folga && Math.min(Math.abs(p.y - braco), Math.abs(p.y + braco)) <= meia;
  }
  return Math.abs(Math.hypot(p.x - curvaX, p.y) - braco) <= meia;
}

/**
 * Contorno do ímã (no referencial local), afastado `afastamento` metros
 * do corpo, como lista de pontos de um polígono fechado.
 */
function contornoLocal(tipo, afastamento, comprimento = BARRA.comprimento) {
  const pts = [];
  if (tipo === 'barra') {
    const a = comprimento / 2 + afastamento;
    const b = BARRA.largura / 2 + afastamento;
    pts.push({ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b });
  } else if (tipo === 'disco') {
    const r = DISCO.raio + afastamento;
    for (let i = 0; i < 48; i++) {
      const t = (2 * Math.PI * i) / 48;
      pts.push({ x: r * Math.cos(t), y: r * Math.sin(t) });
    }
  } else {
    const { pontaX, curvaX, braco, espessura } = FERRADURA;
    const ext = braco + espessura / 2 + afastamento; // raio externo
    const int = braco - espessura / 2 - afastamento; // raio interno
    const ponta = pontaX + afastamento;
    // lado de fora: da ponta Norte, pela curva externa, até a ponta Sul
    pts.push({ x: ponta, y: -ext });
    for (let i = 0; i <= 16; i++) {
      const t = -Math.PI / 2 - (Math.PI * i) / 16;
      pts.push({ x: curvaX + ext * Math.cos(t), y: ext * Math.sin(t) });
    }
    pts.push({ x: ponta, y: ext });
    // lado de dentro (a abertura), voltando pela curva interna
    pts.push({ x: ponta, y: int });
    for (let i = 0; i <= 16; i++) {
      const t = Math.PI / 2 + (Math.PI * i) / 16;
      pts.push({ x: curvaX + int * Math.cos(t), y: int * Math.sin(t) });
    }
    pts.push({ x: ponta, y: -int });
  }
  return pts;
}

/**
 * Amostra `n` pontos igualmente espaçados no contorno afastado do ímã,
 * com a normal apontando para fora. Coordenadas locais.
 * `comprimento` (m) vale só para a barra (pedaços de ímã quebrado).
 */
export function amostrarContorno(tipo, afastamento, n, comprimento) {
  const pol = contornoLocal(tipo, afastamento, comprimento);
  // área com sinal → orientação do polígono
  let area = 0;
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i];
    const b = pol[(i + 1) % pol.length];
    area += a.x * b.y - b.x * a.y;
  }
  const sinal = area > 0 ? 1 : -1;
  const arestas = pol.map((a, i) => {
    const b = pol[(i + 1) % pol.length];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    return { a, b, l };
  });
  const total = arestas.reduce((s, e) => s + e.l, 0);
  const amostras = [];
  let k = 0;
  let acumulado = 0;
  for (let i = 0; i < n; i++) {
    const alvo = ((i + 0.5) * total) / n;
    while (acumulado + arestas[k].l < alvo) acumulado += arestas[k++].l;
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
