import { describe, it, expect } from 'vitest';
import {
  biotSavartNumerico,
  campoCentroEspira,
  campoFioInfinito,
  campoSolenoideLongo,
  integraisElipticas,
  somarEspira,
  somarFio,
} from '../src/modulos/campo-magnetico/biot-savart.js';
import {
  ESPIRA,
  FIO,
  SOLENOIDE,
  criarCorrente,
  dentroDoCondutor,
  espirasDoSolenoide,
  posicoesDasVoltas,
  sobreACorrente,
  voltasPorMetro,
} from '../src/modulos/campo-magnetico/correntes.js';
import { campoDipolo, campoTotal, modulo, MU0 } from '../src/modulos/campo-magnetico/fisica.js';
import { criarFonte, montarFontes } from '../src/modulos/campo-magnetico/fontes.js';

/** Diferença relativa entre dois números. */
const relativo = (a, b) => Math.abs(a - b) / Math.abs(b);

/** Campo de uma única fonte de corrente no ponto (x, y). */
function campoDe(obj, x, y) {
  return campoTotal(montarFontes([obj]), x, y);
}

/** Caminho 3D (para a soma numérica) de uma espira de raio a, centro (cx, cy),
 *  eixo ao longo de x, com a corrente no sentido que dá campo para +x. */
function caminhoEspira(cx, cy, a, pedacos = 4000) {
  const pts = [];
  for (let k = 0; k <= pedacos; k++) {
    const t = (2 * Math.PI * k) / pedacos;
    pts.push({ x: cx, y: cy + a * Math.cos(t), z: a * Math.sin(t) });
  }
  return pts;
}

describe('Integrais elípticas', () => {
  it('K(0) = E(0) = π/2', () => {
    const { K, E } = integraisElipticas(0);
    expect(K).toBeCloseTo(Math.PI / 2, 14);
    expect(E).toBeCloseTo(Math.PI / 2, 14);
  });

  it('valores de tabela para m = 0,5', () => {
    const { K, E } = integraisElipticas(0.5);
    expect(K).toBeCloseTo(1.8540746773013719, 12);
    expect(E).toBeCloseTo(1.3506438810476755, 12);
  });

  it('relação de Legendre: E·K′ + E′·K − K·K′ = π/2', () => {
    for (const m of [0.1, 0.3, 0.7, 0.95]) {
      const a = integraisElipticas(m);
      const b = integraisElipticas(1 - m);
      expect(a.E * b.K + b.E * a.K - a.K * b.K).toBeCloseTo(Math.PI / 2, 12);
    }
  });
});

describe('Fio retilíneo (perpendicular à tela)', () => {
  it('B = μ0·I/(2π·r), a várias distâncias e correntes', () => {
    for (const I of [0.5, 2, 5, 10]) {
      for (const r of [0.006, 0.01, 0.03, 0.1]) {
        const fio = { ...criarCorrente('fio', 0.01, -0.02), corrente: I };
        const b = campoDe(fio, 0.01 + r, -0.02);
        expect(relativo(modulo(b), campoFioInfinito(I, r))).toBeLessThan(1e-12);
        expect(relativo(modulo(b), (MU0 * I) / (2 * Math.PI * r))).toBeLessThan(1e-12);
      }
    }
  });

  it('dobrar a distância divide o campo por dois', () => {
    const fio = criarCorrente('fio');
    expect(modulo(campoDe(fio, 0.02, 0)) / modulo(campoDe(fio, 0.04, 0))).toBeCloseTo(2, 10);
  });

  it('confere com a soma numérica de Biot–Savart ao longo de um fio comprido', () => {
    // fio de 40 m, de z = +20 m até z = −20 m: corrente saindo da tela
    const pts = [];
    const pedacos = 200000;
    for (let k = 0; k <= pedacos; k++) pts.push({ x: 0, y: 0, z: 20 - (40 * k) / pedacos });
    const fio = { ...criarCorrente('fio'), corrente: 3 };
    for (const [x, y] of [[0.02, 0], [-0.015, 0.025]]) {
      const n = biotSavartNumerico(pts, 3, { x, y, z: 0 });
      const b = campoDe(fio, x, y);
      expect(Math.hypot(b.bx - n.bx, b.by - n.by) / Math.hypot(n.bx, n.by)).toBeLessThan(1e-4);
      expect(Math.abs(n.bz)).toBeLessThan(1e-12); // o campo fica no plano da tela
    }
  });

  it('regra da mão direita: corrente saindo (⊙) → campo no sentido anti-horário na tela', () => {
    const fio = criarCorrente('fio'); // sentido +1 = saindo
    // à direita do fio o campo aponta para cima (y negativo na tela)
    const b = campoDe(fio, 0.03, 0);
    expect(b.by).toBeLessThan(0);
    expect(Math.abs(b.bx)).toBeLessThan(1e-15);
    // acima do fio, aponta para a esquerda
    expect(campoDe(fio, 0, -0.03).bx).toBeLessThan(0);
  });

  it('inverter a corrente (⊗) inverte o campo', () => {
    const sai = criarCorrente('fio');
    const entra = { ...sai, sentido: -1 };
    const a = campoDe(sai, 0.02, 0.01);
    const b = campoDe(entra, 0.02, 0.01);
    expect(b.bx).toBeCloseTo(-a.bx, 15);
    expect(b.by).toBeCloseTo(-a.by, 15);
  });

  it('o campo é sempre perpendicular à reta que liga o ponto ao fio', () => {
    const fio = criarCorrente('fio', 0.01, 0.01);
    for (const [x, y] of [[0.05, 0.02], [-0.03, 0.04], [0.01, -0.06]]) {
      const b = campoDe(fio, x, y);
      const produto = b.bx * (x - 0.01) + b.by * (y - 0.01);
      expect(Math.abs(produto) / (modulo(b) * Math.hypot(x - 0.01, y - 0.01))).toBeLessThan(1e-12);
    }
  });

  it('dentro do fio o campo cresce do centro (zero) até a superfície', () => {
    const fio = criarCorrente('fio');
    const R = FIO.raio;
    expect(modulo(campoDe(fio, 0, 0))).toBe(0);
    const meio = modulo(campoDe(fio, R / 2, 0));
    const borda = modulo(campoDe(fio, R, 0));
    expect(meio / borda).toBeCloseTo(0.5, 10);
    expect(relativo(borda, campoFioInfinito(fio.corrente, R))).toBeLessThan(1e-12);
  });

  it('dois fios com correntes opostas: no meio os campos se somam', () => {
    const a = criarFonte('fio', -0.02, 0);
    const b = { ...criarFonte('fio', 0.02, 0), sentido: -1 };
    const meio = campoTotal(montarFontes([a, b]), 0, 0);
    expect(relativo(modulo(meio), 2 * campoFioInfinito(5, 0.02))).toBeLessThan(1e-12);
  });

  it('dois fios com correntes iguais: no meio os campos se anulam', () => {
    const a = criarFonte('fio', -0.02, 0);
    const b = criarFonte('fio', 0.02, 0);
    expect(modulo(campoTotal(montarFontes([a, b]), 0, 0))).toBeLessThan(1e-18);
  });
});

describe('Espira circular', () => {
  it('no centro: B = μ0·N·I/(2R)', () => {
    for (const voltas of [1, 5, 20]) {
      for (const I of [0.5, 5, 10]) {
        const e = { ...criarCorrente('espira', 0.02, 0.01, 0.7), voltas, corrente: I };
        const b = campoDe(e, 0.02, 0.01);
        expect(relativo(modulo(b), campoCentroEspira(I, ESPIRA.raio, voltas))).toBeLessThan(1e-12);
        expect(relativo(modulo(b), (MU0 * voltas * I) / (2 * ESPIRA.raio))).toBeLessThan(1e-12);
        // e aponta ao longo do eixo
        expect(Math.atan2(b.by, b.bx)).toBeCloseTo(0.7, 10);
      }
    }
  });

  it('no eixo: B = μ0·I·R²/(2(R² + z²)^(3/2))', () => {
    const espira = { x: 0, y: 0, ux: 1, uy: 0, a: 0.03, i: 2 };
    for (const z of [0.01, 0.03, -0.05, 0.12]) {
      const s = { bx: 0, by: 0 };
      somarEspira(espira, z, 0, s);
      const esperado = (MU0 * 2 * 0.03 ** 2) / (2 * (0.03 ** 2 + z * z) ** 1.5);
      expect(relativo(s.bx, esperado)).toBeLessThan(1e-12);
      expect(Math.abs(s.by)).toBeLessThan(1e-20);
    }
  });

  it('fora do eixo: confere com a soma numérica de Biot–Savart', () => {
    const espira = { x: 0.01, y: -0.01, ux: 1, uy: 0, a: 0.03, i: 2 };
    const caminho = caminhoEspira(0.01, -0.01, 0.03);
    for (const [x, y] of [[0.02, 0.01], [-0.03, 0.04], [0.04, -0.01], [0.012, 0.022], [0.2, 0.15]]) {
      const s = { bx: 0, by: 0 };
      somarEspira(espira, x, y, s);
      const n = biotSavartNumerico(caminho, 2, { x, y, z: 0 });
      expect(Math.hypot(s.bx - n.bx, s.by - n.by) / Math.hypot(n.bx, n.by)).toBeLessThan(1e-5);
    }
  });

  it('longe, a espira se comporta como um ímã (dipolo de momento m = N·I·πR²)', () => {
    const e = { ...criarCorrente('espira'), voltas: 10, corrente: 4 };
    const m = 10 * 4 * Math.PI * ESPIRA.raio ** 2;
    for (const [x, y] of [[0.6, 0], [0, 0.6], [0.4, 0.5]]) {
      const b = campoDe(e, x, y);
      const d = campoDipolo({ x: 0, y: 0, angulo: 0, momento: m }, x, y);
      expect(Math.hypot(b.bx - d.bx, b.by - d.by) / modulo(d)).toBeLessThan(0.01);
    }
  });

  it('a corrente fura a tela saindo (⊙) de um lado e entrando (⊗) do outro', () => {
    // perto de cada lado do fio, o campo gira como em volta de um fio reto
    const e = criarCorrente('espira'); // eixo para a direita (+x)
    const a = ESPIRA.raio;
    // lado de cima (y = −a): corrente saindo → à direita do fio, campo para cima
    expect(campoDe(e, 0.006, -a).by).toBeLessThan(0);
    // lado de baixo (y = +a): corrente entrando → à direita do fio, campo para baixo
    expect(campoDe(e, 0.006, a).by).toBeGreaterThan(0);
  });
});

describe('Solenoide', () => {
  it('longo: no interior, B = μ0·n·I', () => {
    // 1 m de comprimento, 1 cm de raio, 1000 voltas (n = 1000 por metro)
    const N = 1000;
    const L = 1;
    const a = 0.01;
    const I = 2;
    const fontes = {
      dipolos: [],
      espiras: posicoesDasVoltas(N, L).map((s) => ({ x: s, y: 0, ux: 1, uy: 0, a, i: I })),
    };
    const esperado = campoSolenoideLongo(I, N / L);
    expect(esperado).toBeCloseTo(MU0 * 1000 * 2, 15);
    // no centro, fora do eixo e longe do centro (mas ainda longe das pontas)
    for (const [x, y] of [[0, 0], [0, 0.005], [0.2, -0.006], [-0.3, 0.003]]) {
      const b = campoTotal(fontes, x, y);
      expect(relativo(modulo(b), esperado)).toBeLessThan(0.002);
      expect(Math.abs(b.by) / modulo(b)).toBeLessThan(0.001); // paralelo ao eixo
    }
    // fora do solenoide, o campo é muito mais fraco
    expect(modulo(campoTotal(fontes, 0, 0.03))).toBeLessThan(esperado / 100);
  });

  it('o solenoide do simulador: no centro, B = μ0·n·I·L/√(L² + 4R²) (comprimento finito)', () => {
    // a fórmula supõe as voltas bem juntinhas; com só 5 voltas (2 cm entre
    // elas) a diferença é maior, mas ainda pequena
    for (const [voltas, tolerancia] of [[5, 0.02], [10, 0.001], [20, 0.001], [40, 0.001]]) {
      const s = { ...criarCorrente('solenoide'), voltas };
      const L = SOLENOIDE.comprimento;
      const R = SOLENOIDE.raio;
      const esperado = campoSolenoideLongo(s.corrente, voltasPorMetro(s)) * (L / Math.sqrt(L * L + 4 * R * R));
      expect(relativo(modulo(campoDe(s, 0, 0)), esperado)).toBeLessThan(tolerancia);
    }
  });

  it('o campo no interior é quase uniforme e cresce com N e com I', () => {
    const s = criarCorrente('solenoide');
    const centro = modulo(campoDe(s, 0, 0));
    expect(relativo(modulo(campoDe(s, 0.02, 0.008)), centro)).toBeLessThan(0.1);
    const dobroN = modulo(campoDe({ ...s, voltas: 2 * s.voltas }, 0, 0));
    const dobroI = modulo(campoDe({ ...s, corrente: 2 * s.corrente }, 0, 0));
    expect(dobroN / centro).toBeCloseTo(2, 2);
    expect(dobroI / centro).toBeCloseTo(2, 10);
  });

  it('é como um ímã em barra: o polo Norte fica na ponta para onde o campo aponta', () => {
    const s = criarCorrente('solenoide', 0, 0, 0); // campo dentro para a direita
    // fora, depois de cada ponta, o campo segue o eixo (sai pelo Norte e entra pelo Sul)
    expect(campoDe(s, 0.09, 0).bx).toBeGreaterThan(0);
    expect(campoDe(s, -0.09, 0).bx).toBeGreaterThan(0);
    // ao lado, por fora, o campo volta (aponta ao contrário)
    expect(campoDe(s, 0, 0.05).bx).toBeLessThan(0);
    const invertido = { ...s, sentido: -1 };
    expect(campoDe(invertido, 0, 0).bx).toBeLessThan(0);
  });

  it('girar o solenoide gira o campo junto', () => {
    const s = criarCorrente('solenoide', 0, 0, Math.PI / 2);
    const b = campoDe(s, 0, 0);
    expect(Math.atan2(b.by, b.bx)).toBeCloseTo(Math.PI / 2, 10);
  });

  it('tem uma espira para cada volta, espalhadas por todo o comprimento', () => {
    const s = { ...criarCorrente('solenoide'), voltas: 12 };
    const espiras = espirasDoSolenoide(s);
    expect(espiras).toHaveLength(12);
    const xs = espiras.map((e) => e.x);
    expect(Math.min(...xs)).toBeGreaterThan(-SOLENOIDE.comprimento / 2);
    expect(Math.max(...xs)).toBeLessThan(SOLENOIDE.comprimento / 2);
    expect(xs[1] - xs[0]).toBeCloseTo(SOLENOIDE.comprimento / 12, 12);
  });
});

describe('Solenoide: soma de uma espira por volta', () => {
  it('o campo do solenoide é a soma dos campos das suas espiras', () => {
    const s = { ...criarCorrente('solenoide', 0.01, -0.02, 0.4), voltas: 17, corrente: 3, sentido: -1 };
    const soma = { dipolos: [], espiras: espirasDoSolenoide(s) };
    for (const [x, y] of [[0.01, -0.02], [0.05, 0.03], [-0.06, -0.01], [0.02, 0.0]]) {
      const a = campoDe(s, x, y);
      const b = campoTotal(soma, x, y);
      expect(Math.hypot(a.bx - b.bx, a.by - b.by) / modulo(b)).toBeLessThan(1e-12);
    }
  });

  it('o modo rápido (só para desenhar as linhas) erra menos de 1% fora do solenoide', () => {
    const s = { ...criarCorrente('solenoide', 0, 0, 0), voltas: 40 };
    const exato = montarFontes([s]);
    const rapido = montarFontes([s], null, true);
    for (const [x, y] of [[0.1, 0], [0, 0.07], [0.09, 0.06], [-0.2, 0.1], [0.04, -0.09]]) {
      const a = campoTotal(rapido, x, y);
      const b = campoTotal(exato, x, y);
      expect(Math.hypot(a.bx - b.bx, a.by - b.by) / modulo(b)).toBeLessThan(0.01);
    }
    // dentro e perto do fio, o modo rápido faz a conta completa
    for (const [x, y] of [[0, 0], [0.03, 0.01], [0.02, 0.026]]) {
      expect(campoTotal(rapido, x, y)).toEqual(campoTotal(exato, x, y));
    }
  });
});

describe('Geometria das fontes de corrente', () => {
  it('o miolo da espira e do solenoide não é condutor, mas dá para tocar nele', () => {
    for (const tipo of ['espira', 'solenoide']) {
      const c = criarCorrente(tipo, 0.01, 0.02);
      expect(dentroDoCondutor(c, 0.01, 0.02)).toBe(false);
      expect(sobreACorrente(c, 0.01, 0.02)).toBe(true);
    }
    const e = criarCorrente('espira');
    expect(dentroDoCondutor(e, 0, ESPIRA.raio)).toBe(true);
    expect(dentroDoCondutor(e, 0, -ESPIRA.raio)).toBe(true);
    const s = criarCorrente('solenoide');
    expect(dentroDoCondutor(s, 0.03, SOLENOIDE.raio)).toBe(true);
    expect(dentroDoCondutor(s, 0.03, 0.05)).toBe(false);
  });

  it('o fio é um círculo do raio dele', () => {
    const f = criarCorrente('fio', 0.05, 0.05);
    expect(dentroDoCondutor(f, 0.05 + FIO.raio * 0.9, 0.05)).toBe(true);
    expect(dentroDoCondutor(f, 0.05 + FIO.raio * 1.1, 0.05)).toBe(false);
  });

  it('cada fonte criada tem um identificador diferente', () => {
    const ids = ['barra', 'fio', 'espira', 'solenoide', 'disco'].map((t) => criarFonte(t).id);
    expect(new Set(ids).size).toBe(5);
  });
});
