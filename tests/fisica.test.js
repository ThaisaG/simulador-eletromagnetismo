import { describe, it, expect } from 'vitest';
import {
  MU0,
  campoDipolo,
  campoNoEixo,
  campoNoEquador,
  linhaDeCampo,
  modulo,
  teslaParaMicrotesla,
} from '../src/modulos/campo-magnetico/fisica.js';

/** Verifica igualdade relativa (tolerância de 1 parte em 10^9). */
function quaseIgual(calculado, esperado, tolRel = 1e-9) {
  expect(Math.abs(calculado - esperado)).toBeLessThanOrEqual(
    tolRel * Math.abs(esperado),
  );
}

const distancias = [0.01, 0.03, 0.05, 0.1, 0.2, 0.5, 1];
const angulos = [0, Math.PI / 6, Math.PI / 2, 2.3, Math.PI, -1.1];
const momentos = [0.1, 1, 2.5];

describe('Fórmula analítica do dipolo no eixo', () => {
  it('B = μ0 m / (2π r³) — valor conhecido', () => {
    // m = 1 A·m², r = 10 cm  →  B = 2e-7 / 1e-3 = 2e-4 T = 200 µT
    quaseIgual(campoNoEixo(1, 0.1), 2e-4);
    quaseIgual(teslaParaMicrotesla(campoNoEixo(1, 0.1)), 200);
  });
});

describe('Campo calculado × fórmula analítica no eixo do dipolo', () => {
  for (const momento of momentos) {
    for (const angulo of angulos) {
      for (const r of distancias) {
        it(`m=${momento} A·m², ângulo=${angulo.toFixed(2)} rad, r=${r} m`, () => {
          const ima = { x: 0.3, y: -0.2, angulo, momento };
          const esperado = campoNoEixo(momento, r);
          const ux = Math.cos(angulo);
          const uy = Math.sin(angulo);

          // Lado do polo Norte: campo aponta no mesmo sentido de m
          const bN = campoDipolo(ima, ima.x + r * ux, ima.y + r * uy);
          quaseIgual(modulo(bN), esperado);
          quaseIgual(bN.bx * ux + bN.by * uy, esperado);

          // Lado do polo Sul: também no sentido de m (entra no polo Sul)
          const bS = campoDipolo(ima, ima.x - r * ux, ima.y - r * uy);
          quaseIgual(modulo(bS), esperado);
          quaseIgual(bS.bx * ux + bS.by * uy, esperado);
        });
      }
    }
  }

  it('o campo no eixo cai com 1/r³', () => {
    const ima = { x: 0, y: 0, angulo: 0, momento: 1 };
    const b1 = campoDipolo(ima, 0.05, 0).bx;
    const b2 = campoDipolo(ima, 0.1, 0).bx;
    quaseIgual(b1 / b2, 8);
  });
});

describe('Campo no plano equatorial', () => {
  it('B = μ0 m / (4π r³), sentido oposto a m', () => {
    const ima = { x: 0, y: 0, angulo: Math.PI / 3, momento: 1.5 };
    const nx = -Math.sin(ima.angulo);
    const ny = Math.cos(ima.angulo);
    for (const r of distancias) {
      const b = campoDipolo(ima, r * nx, r * ny);
      const esperado = campoNoEquador(ima.momento, r);
      quaseIgual(modulo(b), esperado);
      const proj = b.bx * Math.cos(ima.angulo) + b.by * Math.sin(ima.angulo);
      quaseIgual(proj, -esperado);
    }
  });

  it('no eixo o campo é o dobro do campo no equador', () => {
    quaseIgual(campoNoEixo(1, 0.07) / campoNoEquador(1, 0.07), 2);
  });
});

describe('Linhas de campo', () => {
  it('a curva r = C·sen²θ é tangente ao campo em todos os pontos', () => {
    const ima = { x: 0.1, y: 0.05, angulo: 0.7, momento: 1 };
    const pontos = linhaDeCampo(ima, 0.2, 0.3, 1, 200);
    for (let i = 1; i < pontos.length - 1; i++) {
      const tx = pontos[i + 1].x - pontos[i - 1].x;
      const ty = pontos[i + 1].y - pontos[i - 1].y;
      const b = campoDipolo(ima, pontos[i].x, pontos[i].y);
      // produto vetorial ≈ 0 (paralelos) e escalar > 0 (mesmo sentido)
      const seno =
        (tx * b.by - ty * b.bx) / (Math.hypot(tx, ty) * modulo(b));
      expect(Math.abs(seno)).toBeLessThan(1e-3);
      expect(tx * b.bx + ty * b.by).toBeGreaterThan(0);
    }
  });
});

describe('Casos especiais', () => {
  it('no centro do dipolo devolve zero em vez de infinito', () => {
    const b = campoDipolo({ x: 0, y: 0, angulo: 0, momento: 1 }, 0, 0);
    expect(b).toEqual({ bx: 0, by: 0 });
  });

  it('μ0 tem o valor clássico 4π × 10⁻⁷ T·m/A', () => {
    quaseIgual(MU0, 1.2566370614359173e-6);
  });
});
