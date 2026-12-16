/**
 * Física do módulo Campo Magnético.
 *
 * Todas as grandezas estão no SI: posições em metros, campo em tesla (T).
 *
 * Fontes de campo dos ímãs:
 *  - dipolo pontual de momento m (A·m²): ímã em disco (e a curva teórica);
 *      B(r) = (μ0 / 4π) · [ 3 (m · r̂) r̂ − m ] / r³
 *  - polos pontuais de intensidade q (A·m): ímã em ferradura;
 *  - prisma uniformemente magnetizado: ímã em barra (e pedaços de barra).
 *    A magnetização uniforme M equivale a dois polos espalhados
 *    por igual nas faces N (+M por área) e S (−M por área); o campo de
 *    cada face retangular tem fórmula exata (ver somarPrisma).
 *
 * Como o simulador é 2D, o campo é calculado no plano do meio do ímã, que
 * contém o vetor m (a altura em que fica a sonda do gaussímetro).
 * O campo das correntes (fio, espira, solenoide) está em biot-savart.js.
 */
import { somarEspira, somarFio, somarSolenoide } from './biot-savart.js';

/** Permeabilidade magnética do vácuo, em T·m/A. */
export const MU0 = 4 * Math.PI * 1e-7;

/**
 * A partir de quantas vezes o tamanho (meia largura ou meia espessura) da
 * face de um ímã em barra o campo dela é calculado por quadratura (ver
 * somarPrisma).
 */
export const LONGE_PRISMA = 12;
/** O mesmo, no cálculo mais leve das linhas de campo (diferença < 0,2%). */
export const LONGE_PRISMA_RAPIDO = 5;

/** μ0 / 4π, em T·m/A. */
const K = MU0 / (4 * Math.PI);

/**
 * Campo magnético de um dipolo pontual no ponto (x, y).
 *
 * @param {{x:number, y:number, angulo:number, momento:number}} ima
 *   posição do centro (m), ângulo do vetor m (rad, a partir do eixo x,
 *   sentido do polo Sul para o polo Norte) e módulo do momento (A·m²).
 * @param {number} x posição em metros
 * @param {number} y posição em metros
 * @returns {{bx:number, by:number}} componentes do campo, em tesla
 */
export function campoDipolo(ima, x, y) {
  const rx = x - ima.x;
  const ry = y - ima.y;
  const r2 = rx * rx + ry * ry;
  if (r2 === 0) return { bx: 0, by: 0 };
  const r = Math.sqrt(r2);
  const mx = ima.momento * Math.cos(ima.angulo);
  const my = ima.momento * Math.sin(ima.angulo);
  const ux = rx / r;
  const uy = ry / r;
  const mDotU = mx * ux + my * uy;
  const fator = K / (r2 * r);
  return {
    bx: fator * (3 * mDotU * ux - mx),
    by: fator * (3 * mDotU * uy - my),
  };
}

/**
 * Campo de um dipolo já descrito pelas componentes do momento.
 * `d` = { x, y, mx, my } (posição em m, momento em A·m²).
 * Soma o resultado em `saida` (para evitar criar objetos no laço).
 */
function somarDipolo(d, x, y, saida) {
  const rx = x - d.x;
  const ry = y - d.y;
  const r2 = rx * rx + ry * ry;
  if (r2 === 0) return;
  const r = Math.sqrt(r2);
  const ux = rx / r;
  const uy = ry / r;
  const mDotU = d.mx * ux + d.my * uy;
  const fator = K / (r2 * r);
  saida.bx += fator * (3 * mDotU * ux - d.mx);
  saida.by += fator * (3 * mDotU * uy - d.my);
}

/**
 * Campo de um polo magnético pontual de intensidade q (em A·m), somado em `saida`:
 *   B = (μ0 / 4π) · q · r̂ / r²
 * q > 0 é um polo Norte (o campo sai dele); q < 0, um polo Sul.
 * Um par de polos +q e −q separados por d equivale a um dipolo m = q·d.
 */
function somarPolo(p, x, y, saida) {
  const rx = x - p.x;
  const ry = y - p.y;
  const r2 = rx * rx + ry * ry;
  if (r2 === 0) return;
  const fator = (K * p.q) / (r2 * Math.sqrt(r2));
  saida.bx += fator * rx;
  saida.by += fator * ry;
}

/**
 * Campo (T) de um ímã prismático (barra), uniformemente magnetizado ao
 * longo do seu eixo, no plano do meio da espessura, somado em `saida`.
 *
 * `p` = { x, y, ux, uy, a, b, h, sigma, longe? }: centro (m), direção
 * unitária do eixo S→N, meio comprimento a, meia largura b (no plano) e
 * meia espessura h (fora do plano), em m; sigma = M = m/V (A/m); longe:
 * de quantas vezes o tamanho da face em diante usar a quadratura.
 *
 * Modelo dos polos espalhados: a magnetização uniforme M equivale a um
 * polo de intensidade +M por área na face N e −M na face S (as faces
 * laterais não têm polo,
 * porque M é paralelo a elas). Cada face é um retângulo 2b × 2h e o campo
 * dela, integrado exatamente, a uma distância d da face (medida para fora)
 * e com u₁ = −b − y′, u₂ = b − y′ (y′: posição lateral do ponto), é
 *   normal:     (μ0/4π)·σ·2·[atan(u₂h/(dR₂)) − atan(u₁h/(dR₁))]
 *   ao longo:   (μ0/4π)·σ·2·[asinh(h/ρ₂) − asinh(h/ρ₁)]
 * com ρₖ = √(d² + uₖ²) e Rₖ = √(ρₖ² + h²). Isso é μ0·H. Dentro do ímã
 * soma-se μ0·M (B = μ0(H + M)), para que as linhas de B sejam contínuas.
 * `comInterior` = false: só μ0·H (o campo que age sobre os polos de
 * outro ímã encostado, ver interacao.js).
 */
export function somarPrisma(p, x, y, saida, comInterior = true) {
  const dx = x - p.x;
  const dy = y - p.y;
  // coordenadas locais: xl ao longo do eixo (S→N), yl de lado
  const xl = dx * p.ux + dy * p.uy;
  const yl = -dx * p.uy + dy * p.ux;
  const h = p.h;
  const u1 = -p.b - yl;
  const u2 = p.b - yl;
  const f = 2 * K * p.sigma;
  let bl = 0; // componente local ao longo do eixo
  let bt = 0; // componente local de lado
  // face N (polo +σ, normal +x) e face S (polo −σ, normal −x)
  // longe da face (mais de LONGE_PRISMA vezes o tamanho dela), a fórmula
  // exata é trocada pela quadratura de Gauss (2 × 2 pontos) da mesma
  // integral: diferença menor que 0,005 %, com menos contas
  const longe2 = ((p.longe ?? LONGE_PRISMA) * Math.max(p.b, h)) ** 2;
  const vg2 = (h * h) / 3; // pontos de Gauss na espessura: ±h/√3
  const ug = p.b / Math.sqrt(3); // e na largura: ±b/√3
  for (let lado = 1; lado >= -1; lado -= 2) {
    let d = lado * xl - p.a; // distância à face, para fora
    if (d * d + yl * yl > longe2) {
      // 4 polos pontuais de σ·área/4, em (±b/√3, ±h/√3) na face
      // (em unidades de f = 2Kσ: os dois polos em ±v somam 2·σ·b·h)
      for (let g = -1; g <= 1; g += 2) {
        const u = g * ug - yl; // do polo pontual até o ponto, de lado, com sinal trocado
        const s2 = d * d + u * u + vg2;
        const c = (p.b * h) / (s2 * Math.sqrt(s2));
        bl += c * d;
        bt -= lado * c * u;
      }
      continue;
    }
    if (Math.abs(d) < 1e-12) d = 1e-12; // sobre a face: do lado de fora
    const d2 = d * d;
    const r1 = d2 + u1 * u1;
    const r2 = d2 + u2 * u2;
    const R1 = Math.sqrt(r1 + h * h);
    const R2 = Math.sqrt(r2 + h * h);
    const normal = Math.atan((u2 * h) / (d * R2)) - Math.atan((u1 * h) / (d * R1));
    // asinh(h/ρ) = ln((h + R)/ρ): a diferença dos dois vira um só logaritmo,
    // ½·ln[(h + R₂)²·ρ₁² / ((h + R₁)²·ρ₂²)]; ρ² mínimo porque só a aresta
    // da face é singular (o campo cresce como um logaritmo)
    const a1 = h + R1;
    const a2 = h + R2;
    const lateral = 0.5 * Math.log((a2 * a2 * Math.max(r1, 1e-14)) / (a1 * a1 * Math.max(r2, 1e-14)));
    // polo ±σ: na face S tudo troca de sinal; a normal da face S é −x
    bl += normal; // (−σ)·(−x) = +x
    bt += lado * lateral;
  }
  bl *= f;
  bt *= f;
  if (comInterior && Math.abs(xl) < p.a && Math.abs(yl) < p.b) bl += MU0 * p.sigma;
  saida.bx += bl * p.ux - bt * p.uy;
  saida.by += bl * p.uy + bt * p.ux;
}

/**
 * Campo magnético da Terra visto de cima (componente horizontal),
 * apontando para o norte. Na tela, o norte fica para cima (y negativo).
 *
 * @param {number} microtesla intensidade, em µT
 * @param {number} anguloNorte direção do norte na tela (rad); −π/2 = para cima
 * @returns {{bx:number, by:number}} em tesla
 */
export function campoTerra(microtesla, anguloNorte = -Math.PI / 2) {
  const b = microtesla * 1e-6;
  return { bx: b * Math.cos(anguloNorte), by: b * Math.sin(anguloNorte) };
}

/**
 * Princípio da superposição: o campo total é a soma vetorial dos campos
 * de todos os dipolos, de todos os polos, dos ímãs em barra (prismas), de
 * todos os fios e espiras com corrente e de um campo uniforme (o da
 * Terra, se ligado).
 *
 * @param {{dipolos: Array<{x:number,y:number,mx:number,my:number}>,
 *          polos?: Array<{x:number,y:number,q:number}>,
 *          prismas?: Array<object>,
 *          fios?: Array<{x:number,y:number,i:number,raio:number}>,
 *          espiras?: Array<{x:number,y:number,ux:number,uy:number,a:number,i:number}>,
 *          solenoides?: Array<object>,
 *          uniforme?: {bx:number, by:number}}} fontes
 * @param {number} x posição em metros
 * @param {number} y posição em metros
 * @returns {{bx:number, by:number}} em tesla
 */
export function campoTotal(fontes, x, y) {
  const saida = {
    bx: fontes.uniforme ? fontes.uniforme.bx : 0,
    by: fontes.uniforme ? fontes.uniforme.by : 0,
  };
  const ds = fontes.dipolos;
  for (let i = 0; i < ds.length; i++) somarDipolo(ds[i], x, y, saida);
  const pr = fontes.prismas;
  if (pr) for (let i = 0; i < pr.length; i++) somarPrisma(pr[i], x, y, saida);
  const ps = fontes.polos;
  if (ps) for (let i = 0; i < ps.length; i++) somarPolo(ps[i], x, y, saida);
  const fs = fontes.fios;
  if (fs) for (let i = 0; i < fs.length; i++) somarFio(fs[i], x, y, saida);
  const es = fontes.espiras;
  if (es) for (let i = 0; i < es.length; i++) somarEspira(es[i], x, y, saida);
  const ss = fontes.solenoides;
  if (ss) for (let i = 0; i < ss.length; i++) somarSolenoide(ss[i], x, y, saida);
  return saida;
}

/** Módulo de um vetor campo. */
export function modulo({ bx, by }) {
  return Math.hypot(bx, by);
}

/** Converte tesla para microtesla. */
export function teslaParaMicrotesla(b) {
  return b * 1e6;
}

/**
 * Fórmula analítica do módulo do campo no eixo do dipolo, à distância r:
 *   B = μ0 m / (2π r³)
 */
export function campoNoEixo(momento, r) {
  return (MU0 * momento) / (2 * Math.PI * r ** 3);
}

/**
 * Fórmula analítica do módulo do campo no plano equatorial, à distância r:
 *   B = μ0 m / (4π r³)
 */
export function campoNoEquador(momento, r) {
  return (MU0 * momento) / (4 * Math.PI * r ** 3);
}

/**
 * Pontos de uma linha de campo do dipolo, usando a equação exata
 *   r(θ) = C · sen²θ,
 * em que θ é medido a partir do vetor m. A linha sai do polo Norte e
 * volta pelo polo Sul. Devolve pontos em metros, do Norte para o Sul.
 *
 * @param {{x:number, y:number, angulo:number}} ima
 * @param {number} C constante da linha (m): distância máxima ao centro
 * @param {number} theta0 ângulo (rad) onde a linha começa, junto ao ímã
 * @param {number} lado +1 ou −1: de que lado do eixo a linha fica
 * @param {number} passos número de segmentos
 */
export function linhaDeCampo(ima, C, theta0, lado, passos = 64) {
  const pontos = [];
  const cos = Math.cos(ima.angulo);
  const sin = Math.sin(ima.angulo);
  for (let i = 0; i <= passos; i++) {
    const t = theta0 + ((Math.PI - 2 * theta0) * i) / passos;
    const r = C * Math.sin(t) ** 2;
    // coordenadas no referencial do ímã (eixo x' ao longo de m)
    const xl = r * Math.cos(t);
    const yl = lado * r * Math.sin(t);
    pontos.push({
      x: ima.x + xl * cos - yl * sin,
      y: ima.y + xl * sin + yl * cos,
    });
  }
  return pontos;
}
