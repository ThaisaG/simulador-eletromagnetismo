/**
 * Campo magnético de correntes elétricas, pela lei de Biot–Savart:
 *
 *   dB = (μ0 / 4π) · I · dl × r̂ / r²
 *
 * Cada pedacinho dl do fio contribui com um dB; o campo total é a soma
 * (integral) de todas as contribuições. Para os formatos usados no
 * simulador, essa soma tem resultado exato conhecido:
 *
 *  - fio retilíneo longo (perpendicular à tela):
 *      B = μ0 I / (2π r), em círculos em volta do fio;
 *  - espira circular: fórmula exata com as integrais elípticas K e E
 *    (o resultado da integral de Biot–Savart ao longo do círculo);
 *  - solenoide: soma das espiras que o formam.
 *
 * Os testes comparam essas fórmulas com a soma numérica direta da lei de
 * Biot–Savart (função `biotSavartNumerico`) e com as fórmulas dos livros.
 *
 * Coordenadas: x para a direita e y para baixo na tela; z entra na tela.
 * Posições em metros, correntes em ampères, campos em tesla.
 */

/** Permeabilidade magnética do vácuo, em T·m/A. */
const MU0 = 4 * Math.PI * 1e-7;

/**
 * Integrais elípticas completas K(m) e E(m), com m = k², pelo método da
 * média aritmético-geométrica (rápido e preciso).
 */
export function integraisElipticas(m) {
  let a = 1;
  let b = Math.sqrt(1 - m);
  let c = Math.sqrt(m);
  let soma = 0.5 * c * c; // 2^(n−1) c_n², para n = 0
  let potencia = 0.5;
  for (let i = 0; i < 30 && Math.abs(c) > 1e-15 * a; i++) {
    const an = (a + b) / 2;
    c = (a - b) / 2;
    b = Math.sqrt(a * b);
    a = an;
    potencia *= 2;
    soma += potencia * c * c;
  }
  const K = Math.PI / (2 * a);
  return { K, E: K * (1 - soma) };
}

/**
 * Campo de um fio retilíneo longo, perpendicular à tela, somado em `saida`.
 * `fio` = { x, y, i, raio }: i > 0 é corrente saindo da tela (⊙);
 * i < 0, entrando (⊗). Fora do fio: B = μ0 I / (2π r), girando em volta
 * dele pela regra da mão direita. Dentro do fio (corrente espalhada por
 * igual): B = μ0 I r / (2π R²), que vai a zero no centro.
 */
export function somarFio(fio, x, y, saida) {
  const rx = x - fio.x;
  const ry = y - fio.y;
  const r2 = rx * rx + ry * ry;
  if (r2 === 0) return;
  const R2 = fio.raio * fio.raio;
  // corrente saindo (−z): dl × r̂ ∝ (−ẑ) × (rx, ry) = (ry, −rx)
  const fator = (MU0 * fio.i) / (2 * Math.PI * Math.max(r2, R2));
  saida.bx += fator * ry;
  saida.by -= fator * rx;
}

/**
 * Campo de uma espira circular, somado em `saida`.
 * `espira` = { x, y, ux, uy, a, i }: centro, direção do eixo (vetor
 * unitário na tela), raio (m) e corrente (A). Com i > 0 o campo no centro
 * aponta no sentido de (ux, uy). A espira fica perpendicular à tela, e o
 * plano da tela contém o eixo dela.
 *
 * Fórmula exata (integral de Biot–Savart ao longo do círculo), com
 * ρ = distância ao eixo e z = posição ao longo do eixo:
 *   α² = a² + ρ² + z² − 2aρ,  β² = a² + ρ² + z² + 2aρ,  k² = 1 − α²/β²
 *   Bz = μ0 I / (2π α² β) · [(a² − ρ² − z²) E(k²) + α² K(k²)]
 *   Bρ = μ0 I z / (2π α² β ρ) · [(a² + ρ² + z²) E(k²) − α² K(k²)]
 */
export function somarEspira(espira, x, y, saida) {
  const dx = x - espira.x;
  const dy = y - espira.y;
  const z = dx * espira.ux + dy * espira.uy;
  const px = dx - z * espira.ux; // componente perpendicular ao eixo
  const py = dy - z * espira.uy;
  const rho = Math.hypot(px, py);
  const a = espira.a;
  const s = a * a + rho * rho + z * z;
  const alfa2 = s - 2 * a * rho;
  if (alfa2 <= 1e-14 * a * a) return; // em cima do fio
  const beta2 = s + 2 * a * rho;
  const beta = Math.sqrt(beta2);
  const { K, E } = integraisElipticas(1 - alfa2 / beta2);
  const C = (MU0 * espira.i) / (2 * Math.PI * alfa2 * beta);
  const bz = C * ((a * a - rho * rho - z * z) * E + alfa2 * K);
  saida.bx += bz * espira.ux;
  saida.by += bz * espira.uy;
  if (rho > 1e-9 * a) {
    const brho = (C * z * (s * E - alfa2 * K)) / rho;
    saida.bx += (brho * px) / rho;
    saida.by += (brho * py) / rho;
  }
}

/** Número de grupos de voltas usados longe do solenoide (modo rápido). */
export const GRUPOS_SOLENOIDE = 12;

/**
 * Campo de um solenoide (fileira de espiras iguais), somado em `saida`.
 * `sol` = { x, y, ux, uy, a, i, comprimento, voltas, rapido }.
 * Soma o campo de cada volta (espira). No modo rápido (usado só para
 * desenhar as linhas de campo), longe do solenoide as voltas são
 * juntadas em poucos grupos: de longe, a diferença é menor que 1%.
 */
export function somarSolenoide(sol, x, y, saida) {
  const { comprimento: L, voltas: N } = sol;
  let grupos = N;
  if (sol.rapido && N > GRUPOS_SOLENOIDE) {
    const dx = x - sol.x;
    const dy = y - sol.y;
    const z = dx * sol.ux + dy * sol.uy;
    const rho = Math.abs(dx * sol.uy - dy * sol.ux);
    const distancia = Math.hypot(Math.max(0, Math.abs(z) - L / 2), rho - sol.a);
    if (distancia > (3 * L) / GRUPOS_SOLENOIDE) grupos = GRUPOS_SOLENOIDE;
  }
  const espira = { x: 0, y: 0, ux: sol.ux, uy: sol.uy, a: sol.a, i: (sol.i * N) / grupos };
  for (let k = 0; k < grupos; k++) {
    const s = -L / 2 + ((k + 0.5) * L) / grupos;
    espira.x = sol.x + s * sol.ux;
    espira.y = sol.y + s * sol.uy;
    somarEspira(espira, x, y, saida);
  }
}

/**
 * Soma numérica direta da lei de Biot–Savart ao longo de um fio dado
 * como uma sequência de pontos 3D (o caminho da corrente). Cada trecho
 * entre dois pontos é um dl; usamos o ponto médio do trecho.
 * Mais lenta: serve para conferir as fórmulas nos testes.
 *
 * @param {Array<{x:number,y:number,z:number}>} caminho
 * @param {number} corrente (A)
 * @param {{x:number,y:number,z:number}} p ponto onde calcular
 * @returns {{bx:number, by:number, bz:number}} em tesla
 */
export function biotSavartNumerico(caminho, corrente, p) {
  const k = (MU0 / (4 * Math.PI)) * corrente;
  let bx = 0;
  let by = 0;
  let bz = 0;
  for (let j = 1; j < caminho.length; j++) {
    const a = caminho[j - 1];
    const b = caminho[j];
    const dlx = b.x - a.x;
    const dly = b.y - a.y;
    const dlz = b.z - a.z;
    const rx = p.x - (a.x + b.x) / 2;
    const ry = p.y - (a.y + b.y) / 2;
    const rz = p.z - (a.z + b.z) / 2;
    const r2 = rx * rx + ry * ry + rz * rz;
    const f = k / (r2 * Math.sqrt(r2));
    // dl × r
    bx += f * (dly * rz - dlz * ry);
    by += f * (dlz * rx - dlx * rz);
    bz += f * (dlx * ry - dly * rx);
  }
  return { bx, by, bz };
}

/** Fórmula dos livros: campo de um fio infinito à distância r. */
export function campoFioInfinito(corrente, r) {
  return (MU0 * corrente) / (2 * Math.PI * r);
}

/** Fórmula dos livros: campo no centro de N espiras de raio R. */
export function campoCentroEspira(corrente, raio, voltas = 1) {
  return (MU0 * voltas * corrente) / (2 * raio);
}

/** Fórmula dos livros: campo no interior de um solenoide longo
 *  (n = voltas por metro). */
export function campoSolenoideLongo(corrente, voltasPorMetro) {
  return MU0 * voltasPorMetro * corrente;
}
