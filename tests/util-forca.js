/**
 * Força magnética (N) sobre um ímã (ou pedaço) devida ao campo de outros.
 * Dipolos: F = ∇(m·B), por diferenças centrais. Polos: F = q·B.
 */
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { dipolosDoIma, montarFontes, polosDoIma } from '../src/modulos/campo-magnetico/imas.js';

export function forcaEntre(ima, outros) {
  const fontes = montarFontes(outros);
  const B = (x, y) => campoTotal(fontes, x, y);
  const h = 1e-6;
  let fx = 0;
  let fy = 0;
  for (const d of dipolosDoIma(ima)) {
    const U = (x, y) => {
      const b = B(x, y);
      return d.mx * b.bx + d.my * b.by;
    };
    fx += (U(d.x + h, d.y) - U(d.x - h, d.y)) / (2 * h);
    fy += (U(d.x, d.y + h) - U(d.x, d.y - h)) / (2 * h);
  }
  for (const p of polosDoIma(ima)) {
    const b = B(p.x, p.y);
    fx += p.q * b.bx;
    fy += p.q * b.by;
  }
  return { fx, fy };
}
