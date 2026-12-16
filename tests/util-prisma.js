/**
 * Fórmulas analíticas do campo de um ímã prismático (barra) uniformemente
 * magnetizado, para conferir o simulador. São escritas aqui de forma
 * independente do código (fisica.js), direto dos livros: o campo no eixo
 * de um prisma de seção 2a × 2b e comprimento L, com remanência
 * Br = μ0·M, a uma distância z da face do polo, é
 *
 *   B(z) = (Br/π) · [ atan( ab / (z·√(a² + b² + z²)) )
 *                   − atan( ab / ((z + L)·√(a² + b² + (z + L)²)) ) ]
 *
 * (é o ângulo sólido com que cada face é vista do ponto).
 */
import { MU0 } from '../src/modulos/campo-magnetico/fisica.js';
import { BARRA } from '../src/modulos/campo-magnetico/imas.js';

/** Medidas (m) e remanência Br = μ0·m/V (T) de uma barra de momento m. */
export function medidasDaBarra(momento, fracao = 1, fracaoLargura = 1) {
  const L = BARRA.comprimento * fracao;
  const a = (BARRA.largura * fracaoLargura) / 2;
  const b = BARRA.espessura / 2;
  const br = (MU0 * momento) / (L * 2 * a * 2 * b);
  return { L, a, b, br };
}

/** B (T) no eixo, a uma distância z (m) da face do polo, fora do ímã. */
export function campoNoEixoDoPrisma(momento, z, fracao = 1, fracaoLargura = 1) {
  const { L, a, b, br } = medidasDaBarra(momento, fracao, fracaoLargura);
  const termo = (s) => Math.atan((a * b) / (s * Math.sqrt(a * a + b * b + s * s)));
  return (br / Math.PI) * (termo(z) - termo(z + L));
}

/** B (T) no centro do ímã: Br menos o campo desmagnetizante das duas faces. */
export function campoNoCentroDoPrisma(momento) {
  const { L, a, b, br } = medidasDaBarra(momento);
  const c = L / 2;
  return br * (1 - (2 / Math.PI) * Math.atan((a * b) / (c * Math.sqrt(a * a + b * b + c * c))));
}

/**
 * Campo (T) no plano do meio somando, por força bruta, os dipolos de
 * pequenos cubinhos do volume da barra (centro na origem, eixo x):
 * outra conta, sem os polos das faces, para conferir fora do eixo.
 */
export function campoPorCubinhos(momento, x, y, n = [80, 20, 10]) {
  const { L, a, b } = medidasDaBarra(momento);
  const K = MU0 / (4 * Math.PI);
  const [nx, ny, nz] = n;
  const m = momento / (nx * ny * nz);
  let bx = 0;
  let by = 0;
  for (let i = 0; i < nx; i++) {
    const px = -L / 2 + ((i + 0.5) * L) / nx;
    for (let j = 0; j < ny; j++) {
      const py = -a + ((j + 0.5) * 2 * a) / ny;
      for (let k = 0; k < nz; k++) {
        const pz = -b + ((k + 0.5) * 2 * b) / nz;
        const rx = x - px;
        const ry = y - py;
        const rz = -pz;
        const r2 = rx * rx + ry * ry + rz * rz;
        const r = Math.sqrt(r2);
        const f = K / (r2 * r);
        const mr = (m * rx) / r;
        bx += f * ((3 * mr * rx) / r - m);
        by += f * ((3 * mr * ry) / r);
      }
    }
  }
  return { bx, by };
}
