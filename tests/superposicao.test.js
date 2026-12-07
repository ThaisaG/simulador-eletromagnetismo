import { describe, it, expect } from 'vitest';
import {
  campoDipolo,
  campoNoEixo,
  campoTerra,
  campoTotal,
  modulo,
} from '../src/modulos/campo-magnetico/fisica.js';

function quaseIgual(calculado, esperado, tolRel = 1e-9, tolAbs = 1e-18) {
  expect(Math.abs(calculado - esperado)).toBeLessThanOrEqual(
    tolRel * Math.abs(esperado) + tolAbs,
  );
}

/** Converte a descrição "ímã" (ângulo + módulo) em dipolo com componentes. */
const dipolo = (x, y, angulo, momento) => ({
  x,
  y,
  mx: momento * Math.cos(angulo),
  my: momento * Math.sin(angulo),
});

describe('Superposição de dois dipolos', () => {
  const A = { x: -0.06, y: 0.01, angulo: 0.4, momento: 1.2 };
  const B = { x: 0.05, y: -0.03, angulo: 2.1, momento: 0.7 };
  const fontes = {
    dipolos: [dipolo(A.x, A.y, A.angulo, A.momento), dipolo(B.x, B.y, B.angulo, B.momento)],
  };

  it('o campo total é a soma vetorial dos campos de cada dipolo', () => {
    const pontos = [
      [0, 0], [0.1, 0.1], [-0.2, 0.05], [0.01, -0.12], [0.3, -0.25],
    ];
    for (const [x, y] of pontos) {
      const total = campoTotal(fontes, x, y);
      const a = campoDipolo(A, x, y);
      const b = campoDipolo(B, x, y);
      quaseIgual(total.bx, a.bx + b.bx);
      quaseIgual(total.by, a.by + b.by);
    }
  });

  it('a ordem dos dipolos não altera o resultado', () => {
    const invertido = { dipolos: [...fontes.dipolos].reverse() };
    const t1 = campoTotal(fontes, 0.02, 0.07);
    const t2 = campoTotal(invertido, 0.02, 0.07);
    quaseIgual(t1.bx, t2.bx);
    quaseIgual(t1.by, t2.by);
  });

  it('dois dipolos iguais no mesmo eixo: no meio, o campo dobra', () => {
    // dipolos em x = ±d, ambos apontando para +x; ponto na origem.
    // Cada um contribui com μ0 m / (2π d³) no sentido +x.
    const d = 0.08;
    const m = 1.5;
    const f = { dipolos: [dipolo(-d, 0, 0, m), dipolo(d, 0, 0, m)] };
    const b = campoTotal(f, 0, 0);
    quaseIgual(b.bx, 2 * campoNoEixo(m, d));
    quaseIgual(b.by, 0, 0, 1e-18);
  });

  it('dois dipolos "de frente" (Norte com Norte): no meio, o campo se anula', () => {
    const d = 0.05;
    const f = { dipolos: [dipolo(-d, 0, 0, 1), dipolo(d, 0, Math.PI, 1)] };
    expect(modulo(campoTotal(f, 0, 0))).toBeLessThan(1e-15);
  });

  it('sem nenhuma fonte, o campo é zero', () => {
    expect(campoTotal({ dipolos: [] }, 0.1, 0.2)).toEqual({ bx: 0, by: 0 });
  });
});

describe('Campo da Terra', () => {
  it('aponta para o norte (para cima na tela) com a intensidade escolhida', () => {
    const t = campoTerra(25);
    quaseIgual(t.bx, 0, 0, 1e-15);
    quaseIgual(t.by, -25e-6);
  });

  it('é somado ao campo dos ímãs', () => {
    const A = { x: 0, y: 0, angulo: 0, momento: 1 };
    const terra = campoTerra(40);
    const f = { dipolos: [dipolo(0, 0, 0, 1)], uniforme: terra };
    const total = campoTotal(f, 0.1, 0.05);
    const ima = campoDipolo(A, 0.1, 0.05);
    quaseIgual(total.bx, ima.bx + terra.bx);
    quaseIgual(total.by, ima.by + terra.by);
  });

  it('longe do ímã, o campo total tende ao campo da Terra', () => {
    const f = { dipolos: [dipolo(0, 0, 0.3, 1)], uniforme: campoTerra(25) };
    const b = campoTotal(f, 5, 5);
    quaseIgual(b.by, -25e-6, 1e-4);
  });
});

describe('Polos magnéticos (usados no ímã em ferradura)', () => {
  it('um polo isolado: campo radial que cai com 1/r²', () => {
    const f = { dipolos: [], polos: [{ x: 0, y: 0, q: 5 }] };
    const b1 = campoTotal(f, 0.03, 0.04); // r = 5 cm
    const b2 = campoTotal(f, 0.06, 0.08); // r = 10 cm
    // B = (μ0/4π) q / r² = 1e-7 · 5 / 0,0025 = 2e-4 T
    quaseIgual(modulo(b1), 2e-4);
    quaseIgual(modulo(b1) / modulo(b2), 4);
    // aponta para fora do polo Norte (q > 0)
    quaseIgual(b1.bx / modulo(b1), 0.6);
    quaseIgual(b1.by / modulo(b1), 0.8);
  });

  it('um par Norte–Sul visto de longe é um dipolo com m = q·d', () => {
    const q = 20;
    const d = 0.04;
    const f = { dipolos: [], polos: [{ x: d / 2, y: 0, q }, { x: -d / 2, y: 0, q: -q }] };
    const dip = { x: 0, y: 0, angulo: 0, momento: q * d };
    for (const [x, y] of [[3, 0], [0, 3], [2, -2]]) {
      const b = campoTotal(f, x, y);
      const e = campoDipolo(dip, x, y);
      expect(modulo({ bx: b.bx - e.bx, by: b.by - e.by }) / modulo(e)).toBeLessThan(1e-3);
    }
  });

  it('dipolos e polos são somados juntos (superposição)', () => {
    const dipolo1 = { x: 0.1, y: 0, mx: 0, my: 1 };
    const polo = { x: -0.1, y: 0.05, q: 3 };
    const juntos = campoTotal({ dipolos: [dipolo1], polos: [polo] }, 0.02, 0.03);
    const a = campoTotal({ dipolos: [dipolo1] }, 0.02, 0.03);
    const b = campoTotal({ dipolos: [], polos: [polo] }, 0.02, 0.03);
    quaseIgual(juntos.bx, a.bx + b.bx);
    quaseIgual(juntos.by, a.by + b.by);
  });
});
