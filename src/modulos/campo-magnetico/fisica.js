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
 */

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
