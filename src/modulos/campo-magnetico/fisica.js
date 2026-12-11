/**
 * Física do módulo Campo Magnético.
 *
 * O ímã é modelado como um dipolo magnético pontual de momento m (em A·m²),
 * localizado no centro do ímã. Todas as grandezas estão no SI:
 * posições em metros, campo em tesla (T).
 *
 *   B(r) = (μ0 / 4π) · [ 3 (m · r̂) r̂ − m ] / r³
 *
 * Como o simulador é 2D, trabalhamos no plano que contém o vetor m.
 * O campo das correntes (fio, espira, solenoide) está em biot-savart.js.
 */
import { somarEspira, somarFio, somarFioDeitado, somarSolenoide } from './biot-savart.js';

/** Permeabilidade magnética do vácuo, em T·m/A. */
export const MU0 = 4 * Math.PI * 1e-7;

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
 * Campo de um polo magnético pontual de "carga" q (em A·m), somado em `saida`:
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
 * de todos os dipolos, de todos os polos, de todos os fios e espiras com
 * corrente e de um campo uniforme (o da Terra, se ligado).
 *
 * @param {{dipolos: Array<{x:number,y:number,mx:number,my:number}>,
 *          polos?: Array<{x:number,y:number,q:number}>,
 *          fios?: Array<{x:number,y:number,i:number,raio:number}>,
 *          espiras?: Array<{x:number,y:number,ux:number,uy:number,a:number,i:number}>,
 *          solenoides?: Array<object>,
 *          fiosDeitados?: Array<object>,
 *          uniforme?: {bx:number, by:number}}} fontes
 * @param {number} x posição em metros
 * @param {number} y posição em metros
 * @returns {{bx:number, by:number, bz?:number}} em tesla (bz, perpendicular
 *   à tela e entrando nela, só quando há fios deitados)
 */
export function campoTotal(fontes, x, y) {
  const saida = {
    bx: fontes.uniforme ? fontes.uniforme.bx : 0,
    by: fontes.uniforme ? fontes.uniforme.by : 0,
  };
  const ds = fontes.dipolos;
  for (let i = 0; i < ds.length; i++) somarDipolo(ds[i], x, y, saida);
  const ps = fontes.polos;
  if (ps) for (let i = 0; i < ps.length; i++) somarPolo(ps[i], x, y, saida);
  const fs = fontes.fios;
  if (fs) for (let i = 0; i < fs.length; i++) somarFio(fs[i], x, y, saida);
  const es = fontes.espiras;
  if (es) for (let i = 0; i < es.length; i++) somarEspira(es[i], x, y, saida);
  const ss = fontes.solenoides;
  if (ss) for (let i = 0; i < ss.length; i++) somarSolenoide(ss[i], x, y, saida);
  // fios deitados acima da mesa: também têm componente perpendicular à tela
  // (saida.bz, z entrando na tela); só existe quando há fios deitados
  const fd = fontes.fiosDeitados;
  if (fd?.length) {
    saida.bz = 0;
    for (let i = 0; i < fd.length; i++) somarFioDeitado(fd[i], x, y, saida);
  }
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
