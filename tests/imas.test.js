import { describe, it, expect } from 'vitest';
import {
  campoDipolo,
  LONGE_PRISMA,
  campoTotal,
  modulo,
} from '../src/modulos/campo-magnetico/fisica.js';
import {
  campoNoCentroDoPrisma,
  campoNoEixoDoPrisma,
  campoPorCubinhos,
} from './util-prisma.js';
import {
  BARRA,
  DISCO,
  FERRADURA,
  TIPOS,
  amostrarContorno,
  comprimentoDaBarra,
  contemPonto,
  criarIma,
  dipolosDoIma,
  montarFontes,
  paraLocal,
  polosDoIma,
  paraMundo,
  prismasDoIma,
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

  it('disco: é um único dipolo no centro, igual à fórmula do dipolo', () => {
    const ima = criarIma('disco', 0.02, -0.01, 1.1, 0.8);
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

  it('barra: é um prisma de tamanho finito (sem dipolos), e bem longe é o dipolo do centro', () => {
    const ima = criarIma('barra', 0.02, -0.01, 1.1, 0.8);
    expect(dipolosDoIma(ima)).toEqual([]);
    expect(prismasDoIma(ima)).toHaveLength(1);
    const f = montarFontes([ima]);
    for (const r of [0.6, 1, 3]) {
      for (const ang of [0, 0.7, Math.PI / 2, 2.5]) {
        const x = ima.x + r * Math.cos(ang);
        const y = ima.y + r * Math.sin(ang);
        const t = campoTotal(f, x, y);
        const d = campoDipolo(ima, x, y);
        // diferença relativa menor que ~(L/r)²
        const erro = Math.hypot(t.bx - d.bx, t.by - d.by) / Math.hypot(d.bx, d.by);
        expect(erro).toBeLessThan((BARRA.comprimento / r) ** 2);
      }
    }
  });
});

describe('Ímã em barra: prisma uniformemente magnetizado', () => {
  /** Campo de uma barra a `z` da face Norte, no eixo, com o ímã girado. */
  const noEixo = (ima, z) => {
    const r = comprimentoDaBarra(ima) / 2 + z;
    const b = campoTotal(montarFontes([ima]), ima.x + r * Math.cos(ima.angulo), ima.y + r * Math.sin(ima.angulo));
    // componente ao longo do eixo (e a de lado, que deve ser nula)
    const c = Math.cos(ima.angulo);
    const s = Math.sin(ima.angulo);
    return { eixo: b.bx * c + b.by * s, lado: -b.bx * s + b.by * c };
  };

  it('perto do polo, no eixo, é a fórmula analítica do ímã prismático', () => {
    const ima = criarIma('barra', 0.03, 0.01, 0.6, 1.4);
    for (const z of [0.0005, 0.001, 0.003, 0.005, 0.01, 0.02, 0.04, 0.1]) {
      const b = noEixo(ima, z);
      // (longe, a face do Sul já entra pela quadratura de Gauss: 1 em 10⁶)
      quaseIgual(b.eixo, campoNoEixoDoPrisma(1.4, z), z < 0.08 ? 1e-12 : 1e-5);
      expect(Math.abs(b.lado)).toBeLessThan(1e-12 * Math.abs(b.eixo));
    }
  });

  it('também no polo Sul (o campo entra) e com polos invertidos', () => {
    const ima = criarIma('barra', 0, 0, Math.PI, 1);
    // ângulo π: o Norte está à esquerda; à direita fica o Sul
    const z = 0.004;
    const b = campoTotal(montarFontes([ima]), BARRA.comprimento / 2 + z, 0);
    quaseIgual(b.bx, -campoNoEixoDoPrisma(1, z));
  });

  it('pedaços de barra: mesma magnetização, com as medidas do pedaço', () => {
    const [sul, norte] = quebrar(criarIma('barra', 0, 0, 0, 1), 'atravessando', () => 999).pedacos;
    // atravessando: metade do comprimento e metade do momento
    expect(norte.fracao).toBe(0.5);
    const z = 0.005;
    quaseIgual(noEixo(norte, z).eixo, campoNoEixoDoPrisma(norte.momento, z, 0.5));
    quaseIgual(noEixo(sul, z).eixo, campoNoEixoDoPrisma(sul.momento, z, 0.5));
    const [dentro] = quebrar(criarIma('barra', 0, 0, 0, 1), 'ao-longo', () => 999).pedacos;
    quaseIgual(noEixo(dentro, z).eixo, campoNoEixoDoPrisma(dentro.momento, z, 1, 0.5), 1e-6);
  });

  it('o dipolo pontual erra muito perto do polo: a barra finita é bem diferente', () => {
    const ima = criarIma('barra', 0, 0, 0, 1);
    const dipolo = (z) => campoDipolo(ima, BARRA.comprimento / 2 + z, 0).bx;
    // a 2 mm do polo, o campo real é mais de 5 vezes o do dipolo pontual
    expect(noEixo(ima, 0.002).eixo / dipolo(0.002)).toBeGreaterThan(5);
    // a 1 cm, ainda cerca do triplo
    expect(noEixo(ima, 0.01).eixo / dipolo(0.01)).toBeGreaterThan(2.5);
  });

  it('fora do eixo, perto do ímã: igual à soma de milhares de dipolos do volume', () => {
    const ima = criarIma('barra', 0, 0, 0, 1);
    const f = montarFontes([ima]);
    for (const [x, y] of [[0.05, 0.005], [0.048, 0.015], [0.03, 0.02], [0, 0.025], [-0.06, -0.03], [0.1, 0.07]]) {
      const t = campoTotal(f, x, y);
      const c = campoPorCubinhos(1, x, y);
      const erro = Math.hypot(t.bx - c.bx, t.by - c.by) / Math.hypot(c.bx, c.by);
      expect(erro, `(${x}, ${y})`).toBeLessThan(2e-3);
    }
  });

  it('dentro do ímã, B = μ0(H + M): no centro, a fórmula analítica, e B·n contínuo nas faces', () => {
    const ima = criarIma('barra', 0, 0, 0, 1);
    const f = montarFontes([ima]);
    quaseIgual(campoTotal(f, 0, 0).bx, campoNoCentroDoPrisma(1));
    expect(campoTotal(f, 0, 0).bx).toBeGreaterThan(0); // dentro, B vai do S para o N
    const face = BARRA.comprimento / 2;
    for (const y of [0, 0.004, -0.008]) {
      const dentro = campoTotal(f, face - 1e-7, y).bx;
      const fora = campoTotal(f, face + 1e-7, y).bx;
      expect(Math.abs(dentro - fora) / Math.abs(fora)).toBeLessThan(1e-3);
    }
  });

  it('longe das faces, a quadratura de Gauss dá o mesmo campo que a fórmula exata', () => {
    // logo antes e logo depois do limite em que a conta muda
    const ima = criarIma('barra', 0, 0, 0, 1);
    const [p] = prismasDoIma(ima);
    const limite = LONGE_PRISMA * Math.max(p.b, p.h);
    for (const t of [0, 0.4, 1, 1.4]) {
      const ponto = (e) => {
        const x = p.a + (limite + e) * Math.cos(t);
        const y = (limite + e) * Math.sin(t);
        return campoTotal(montarFontes([ima]), x, y);
      };
      const a = ponto(-1e-9);
      const b = ponto(1e-9);
      expect(Math.hypot(a.bx - b.bx, a.by - b.by) / Math.hypot(a.bx, a.by)).toBeLessThan(5e-5);
    }
  });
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
