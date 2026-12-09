import { describe, it, expect } from 'vitest';
import {
  campoDipolo,
  campoTotal,
  modulo,
} from '../src/modulos/campo-magnetico/fisica.js';
import {
  BARRA,
  DISCO,
  FERRADURA,
  TIPOS,
  amostrarContorno,
  contemPonto,
  criarIma,
  dipolosDoIma,
  montarFontes,
  paraLocal,
  polosDoIma,
  paraMundo,
  raioEnvolvente,
} from '../src/modulos/campo-magnetico/imas.js';
import { quebrar } from '../src/modulos/campo-magnetico/quebrar.js';

function quaseIgual(calculado, esperado, tolRel = 1e-9, tolAbs = 1e-18) {
  expect(Math.abs(calculado - esperado)).toBeLessThanOrEqual(
    tolRel * Math.abs(esperado) + tolAbs,
  );
}

describe('Tipos de ímã', () => {
  it('existem os três tipos: barra, ferradura e disco', () => {
    expect(Object.keys(TIPOS)).toEqual(['barra', 'ferradura', 'disco']);
  });

  it('cada ímã criado recebe um identificador diferente', () => {
    const a = criarIma('barra');
    const b = criarIma('barra');
    expect(a.id).not.toBe(b.id);
  });

  it('tipo desconhecido gera erro', () => {
    expect(() => criarIma('cubo')).toThrow();
  });

  for (const tipo of ['barra', 'disco']) {
    it(`${tipo}: é um único dipolo no centro, igual à fórmula do dipolo`, () => {
      const ima = criarIma(tipo, 0.02, -0.01, 1.1, 0.8);
      const ds = dipolosDoIma(ima);
      expect(ds).toHaveLength(1);
      const f = montarFontes([ima]);
      for (const [x, y] of [[0.1, 0.1], [-0.15, 0.02], [0.03, 0.2]]) {
        const t = campoTotal(f, x, y);
        const d = campoDipolo(ima, x, y);
        quaseIgual(t.bx, d.bx);
        quaseIgual(t.by, d.by);
      }
    });
  }
});

describe('Ímã em ferradura', () => {
  const ima = criarIma('ferradura', 0.01, 0.02, 0.5, 1.3);
  const polos = polosDoIma(ima);

  it('é representado por polos Norte e Sul de mesma intensidade, sem dipolos', () => {
    expect(dipolosDoIma(ima)).toEqual([]);
    const norte = polos.filter((p) => p.q > 0).reduce((s, p) => s + p.q, 0);
    const sul = polos.filter((p) => p.q < 0).reduce((s, p) => s + p.q, 0);
    quaseIgual(norte, -sul);
  });

  it('o momento equivalente (q × distância) é a força do ímã e vai do Sul para o Norte', () => {
    // momento de um conjunto de polos: m = Σ q·r
    const mx = polos.reduce((s, p) => s + p.q * (p.x - ima.x), 0);
    const my = polos.reduce((s, p) => s + p.q * (p.y - ima.y), 0);
    quaseIgual(Math.hypot(mx, my), ima.momento);
    const local = {
      x: mx * Math.cos(ima.angulo) + my * Math.sin(ima.angulo),
      y: -mx * Math.sin(ima.angulo) + my * Math.cos(ima.angulo),
    };
    // braço Norte fica em y local negativo
    quaseIgual(local.y, -ima.momento);
    expect(Math.abs(local.x)).toBeLessThan(1e-12);
  });

  it('os polos ficam dentro das pontas: Norte no braço Norte, Sul no braço Sul', () => {
    for (const p of polos) {
      expect(contemPonto(ima, p.x, p.y)).toBe(true);
      const l = paraLocal(ima, p.x, p.y);
      expect(Math.sign(l.y)).toBe(p.q > 0 ? -1 : 1);
      expect(l.x).toBeGreaterThan(FERRADURA.pontaX - 0.01);
    }
  });

  it('entre as pontas, o campo vai do polo Norte para o polo Sul', () => {
    const f = montarFontes([ima]);
    const p = paraMundo(ima, FERRADURA.pontaX, 0); // meio da abertura
    const b = campoTotal(f, p.x, p.y);
    const local = {
      x: b.bx * Math.cos(ima.angulo) + b.by * Math.sin(ima.angulo),
      y: -b.bx * Math.sin(ima.angulo) + b.by * Math.cos(ima.angulo),
    };
    expect(local.y).toBeGreaterThan(0); // do braço Norte (y<0) para o Sul (y>0)
    expect(Math.abs(local.y)).toBeGreaterThan(Math.abs(local.x));
  });

  it('muito longe, parece um único dipolo com o mesmo momento', () => {
    const centro = paraMundo(ima, FERRADURA.pontaX - 0.003, 0);
    const equivalente = { x: centro.x, y: centro.y, angulo: ima.angulo - Math.PI / 2, momento: ima.momento };
    const f = montarFontes([ima]);
    for (const [x, y] of [[2, 0], [0, 2], [-1.5, 1.5]]) {
      const t = campoTotal(f, x, y);
      const e = campoDipolo(equivalente, x, y);
      expect(modulo({ bx: t.bx - e.bx, by: t.by - e.by }) / modulo(e)).toBeLessThan(0.001);
    }
  });
});

describe('Geometria', () => {
  it('paraLocal e paraMundo são inversas', () => {
    const ima = criarIma('barra', 0.1, -0.2, 2.2);
    const p = paraMundo(ima, 0.03, -0.01);
    const l = paraLocal(ima, p.x, p.y);
    quaseIgual(l.x, 0.03);
    quaseIgual(l.y, -0.01);
  });

  it('barra: o centro está dentro e um ponto além da ponta está fora', () => {
    const ima = criarIma('barra', 0, 0, Math.PI / 2);
    expect(contemPonto(ima, 0, 0)).toBe(true);
    expect(contemPonto(ima, 0, BARRA.comprimento / 2 - 0.001)).toBe(true);
    expect(contemPonto(ima, 0, BARRA.comprimento / 2 + 0.001)).toBe(false);
    expect(contemPonto(ima, BARRA.comprimento / 2 - 0.001, 0)).toBe(false);
  });

  it('disco: dentro e fora do círculo', () => {
    const ima = criarIma('disco', 0.05, 0.05);
    expect(contemPonto(ima, 0.05 + DISCO.raio * 0.9, 0.05)).toBe(true);
    expect(contemPonto(ima, 0.05 + DISCO.raio * 1.1, 0.05)).toBe(false);
  });

  it('ferradura: os braços estão dentro, a abertura entre eles está fora', () => {
    const ima = criarIma('ferradura');
    expect(contemPonto(ima, 0.02, FERRADURA.braco)).toBe(true);
    expect(contemPonto(ima, 0.02, -FERRADURA.braco)).toBe(true);
    expect(contemPonto(ima, 0.02, 0)).toBe(false);
    expect(contemPonto(ima, FERRADURA.curvaX - FERRADURA.braco, 0)).toBe(true);
  });

  it('a folga aumenta a área de toque', () => {
    const ima = criarIma('disco');
    expect(contemPonto(ima, DISCO.raio + 0.002, 0)).toBe(false);
    expect(contemPonto(ima, DISCO.raio + 0.002, 0, 0.003)).toBe(true);
  });

  for (const tipo of ['barra', 'ferradura', 'disco']) {
    it(`${tipo}: o contorno fica fora do ímã e a normal aponta para fora`, () => {
      const ima = criarIma(tipo);
      const d = 0.003;
      for (const a of amostrarContorno(tipo, d, 120)) {
        // fora do ímã, mas perto dele (a cerca de 3 mm)
        expect(contemPonto(ima, a.x, a.y)).toBe(false);
        expect(contemPonto(ima, a.x, a.y, 1.5 * d)).toBe(true);
        // seguindo a normal, afasta-se do ímã
        expect(contemPonto(ima, a.x + d * a.nx, a.y + d * a.ny, 1.5 * d)).toBe(false);
        quaseIgual(Math.hypot(a.nx, a.ny), 1);
      }
    });
  }
});

describe('Contorno dos pedaços de ímã quebrado', () => {
  let id = 9000;
  const novoId = () => id++;
  const casos = [
    ['barra', 'atravessando'],
    ['barra', 'ao-longo'],
    ['disco', 'atravessando'],
    ['disco', 'ao-longo'],
    ['ferradura', 'atravessando'],
    ['ferradura', 'ao-longo'],
    ['ferradura', 'perna-norte'],
  ];
  for (const [tipo, corte] of casos) {
    it(`${tipo}, ${corte}: o contorno fica fora do pedaço e a normal aponta para fora`, () => {
      for (const p of quebrar(criarIma(tipo, 0.02, 0.01, 0.7, 1), corte, novoId).pedacos) {
        const d = 0.003;
        const c = Math.cos(p.angulo);
        const s = Math.sin(p.angulo);
        const mundo = (a) => ({ x: p.x + a.x * c - a.y * s, y: p.y + a.x * s + a.y * c });
        for (const a of amostrarContorno(p, d, 120)) {
          const m = mundo(a);
          expect(contemPonto(p, m.x, m.y)).toBe(false);
          expect(contemPonto(p, m.x, m.y, 1.5 * d)).toBe(true);
          const f = mundo({ x: a.x + d * a.nx, y: a.y + d * a.ny });
          expect(contemPonto(p, f.x, f.y, 1.5 * d)).toBe(false);
        }
        // o círculo envolvente contém o pedaço todo
        for (const a of amostrarContorno(p, 0, 60)) {
          expect(Math.hypot(a.x, a.y)).toBeLessThanOrEqual(raioEnvolvente(p) + 1e-9);
        }
      }
    });
  }
});
