import { describe, it, expect } from 'vitest';
import { MU0, campoTerra, campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { criarFonte, montarFontes } from '../src/modulos/campo-magnetico/fontes.js';
import { ESPIRA, SOLENOIDE } from '../src/modulos/campo-magnetico/correntes.js';
import { BARRA } from '../src/modulos/campo-magnetico/imas.js';
import { campoNoEixoDoPrisma } from './util-prisma.js';
import {
  EIXOS_VISOR,
  UNIDADES,
  formatarCampo,
  leituraDaSonda,
  leituraNosEixos,
} from '../src/modulos/campo-magnetico/medidas.js';
import {
  decomporCampo,
  medirNaSonda,
  nomesDasFontes,
  separarFontes,
  sondaDePe,
  textosDoCalculo,
} from '../src/modulos/campo-magnetico/calculo.js';
import { FORMULAS_AVANCADO, FORMULAS_BASICO, EIXOS } from '../src/modulos/campo-magnetico/textos-calculo.js';

const K = MU0 / (4 * Math.PI);
const DE_PE = 0; // ângulo da sonda com a ponta para cima: eixos da sonda = x e y

/** Medida com a convenção x para a direita, y para cima (posição em m, y da tela para baixo). */
function medir(objetos, x, y, { terra = null, angulo = DE_PE } = {}) {
  return medirNaSonda(separarFontes(objetos, terra), x, y, angulo);
}

describe('Convenção dos eixos: x para a direita, y para cima', () => {
  const ima = () => [criarFonte('barra', 0, 0, 0)]; // horizontal, N à direita

  it('sonda no eixo, à direita do N: Bx > 0 e By ≈ 0', () => {
    const m = medir(ima(), 0.1, 0);
    expect(m.total.bx).toBeGreaterThan(0);
    expect(Math.abs(m.total.by)).toBeLessThan(1e-9 * m.total.bx);
    // o visor (sonda de pé) mostra o mesmo
    expect(m.leitura.bx).toBeGreaterThan(0);
    expect(Math.abs(m.leitura.by)).toBeLessThan(1e-9 * m.leitura.bx);
  });

  it('sonda acima do centro: Bx < 0 e By ≈ 0 (oposto a m)', () => {
    // acima na tela = y interno negativo
    const m = medir(ima(), 0, -0.1);
    expect(m.total.bx).toBeLessThan(0);
    expect(Math.abs(m.total.by)).toBeLessThan(1e-9 * Math.abs(m.total.bx));
    expect(m.leitura.bx).toBeLessThan(0);
  });

  it('sonda abaixo do centro: também Bx < 0', () => {
    expect(medir(ima(), 0, 0.1).total.bx).toBeLessThan(0);
  });

  it('sonda no eixo, à esquerda do S: Bx > 0 (o campo volta a entrar pelo S)', () => {
    expect(medir(ima(), -0.1, 0).total.bx).toBeGreaterThan(0);
  });

  it('ímã de pé com o N para cima, sonda acima dele: By > 0', () => {
    const m = medir([criarFonte('barra', 0, 0, -Math.PI / 2)], 0, -0.1);
    expect(m.total.by).toBeGreaterThan(0);
    expect(Math.abs(m.total.bx)).toBeLessThan(1e-9 * m.total.by);
  });

  it('campo da Terra aponta para o norte, para cima: By > 0', () => {
    const m = medir([], 0.03, 0.02, { terra: campoTerra(25) });
    expect(m.total.by).toBeCloseTo(25e-6, 12);
    expect(Math.abs(m.total.bx)).toBeLessThan(1e-15);
  });

  it('fio com corrente saindo da tela (⊙): campo anti-horário, para cima à direita do fio', () => {
    const fio = criarFonte('fio', 0, 0);
    expect(fio.sentido).toBe(1);
    expect(medir([fio], 0.05, 0).total.by).toBeGreaterThan(0);
    expect(medir([fio], 0, -0.05).total.bx).toBeLessThan(0); // acima do fio: para a esquerda
  });

  it('o ângulo da direção é medido a partir do eixo x, no sentido anti-horário', () => {
    const t = textosDoCalculo(medir([criarFonte('barra', 0, 0, -Math.PI / 2)], 0, -0.1), 'uT', DE_PE);
    expect(t.direcao).toMatch(/^θ = 90,0°/);
    const t2 = textosDoCalculo(medir([criarFonte('barra', 0, 0, 0)], 0, -0.1), 'uT', DE_PE);
    expect(t2.direcao).toMatch(/^θ = 180,0°/);
  });
});

describe('Fórmulas do painel correspondem ao cálculo', () => {
  it('ímã em disco: dipolo, 2m/r³ no eixo e m/r³ na perpendicular, a qualquer distância', () => {
    const o = criarFonte('disco', 0, 0, 0);
    for (const r of [0.06, 0.12, 0.3]) {
      expect(medir([o], r, 0).total.bx).toBeCloseTo((K * 2 * o.momento) / r ** 3, 12);
      expect(medir([o], 0, -r).total.bx).toBeCloseTo((-K * o.momento) / r ** 3, 12);
    }
  });

  it('ímã em barra: bem longe, 2m/r³ no eixo e m/r³ na perpendicular', () => {
    const o = criarFonte('barra', 0, 0, 0);
    for (const r of [1, 2, 5]) {
      // a diferença para o dipolo cai com (L/r)²: 0,3% a 1 m
      const tol = 4 * (BARRA.comprimento / r) ** 2 * 0.15;
      const noEixo = (K * 2 * o.momento) / r ** 3;
      const deLado = (-K * o.momento) / r ** 3;
      expect(Math.abs(medir([o], r, 0).total.bx / noEixo - 1)).toBeLessThan(tol);
      expect(Math.abs(medir([o], 0, -r).total.bx / deLado - 1)).toBeLessThan(tol);
      expect(medir([o], r, 0).total.by).toBeCloseTo(0, 15);
    }
  });

  it('ímã em barra: perto do polo, a tabela dá a fórmula exata do ímã prismático', () => {
    const o = criarFonte('barra', 0, 0, 0);
    for (const z of [0.002, 0.01, 0.03]) {
      const b = medir([o], BARRA.comprimento / 2 + z, 0).total.bx;
      expect(b / campoNoEixoDoPrisma(o.momento, z) - 1).toBeCloseTo(0, 9);
    }
  });

  it('dobrando a distância, o campo do ímã fica 8 vezes menor', () => {
    const disco = [criarFonte('disco', 0, 0, 0)];
    expect(medir(disco, 0.1, 0).total.bx / medir(disco, 0.2, 0).total.bx).toBeCloseTo(8, 9);
    // a barra também, longe dela (perto, ela não é um ponto)
    const barra = [criarFonte('barra', 0, 0, 0)];
    expect(medir(barra, 1, 0).total.bx / medir(barra, 2, 0).total.bx).toBeCloseTo(8, 1);
    expect(medir(barra, 0.1, 0).total.bx / medir(barra, 0.2, 0).total.bx).toBeGreaterThan(9);
  });

  it('ímã em ferradura: de longe, segue a fórmula do dipolo m = q·d', () => {
    const o = criarFonte('ferradura', 0, 0, 0);
    // pontas para a direita (+x); os polos ficam um em cima do outro: m na vertical
    const r = 1;
    const b = medir([o], 0, -r).total;
    expect(Math.hypot(b.bx, b.by) / ((K * 2 * o.momento) / r ** 3)).toBeCloseTo(1, 1);
  });

  it('fio: B = μ0·i/(2π·d), com d até o centro do fio', () => {
    const fio = criarFonte('fio', 0, 0);
    const d = 0.04;
    const m = medir([fio], d, 0);
    expect(m.parcelas[0].distancia).toBeCloseTo(d, 12);
    expect(m.total.by).toBeCloseTo((MU0 * fio.corrente) / (2 * Math.PI * d), 12);
  });

  it('espira: no centro, B = μ0·N·i/(2R)', () => {
    const e = criarFonte('espira', 0, 0, 0);
    const b = medir([e], 0, 0).total;
    expect(b.bx / ((MU0 * e.voltas * e.corrente) / (2 * ESPIRA.raio))).toBeCloseTo(1, 9);
  });

  it('solenoide: no centro, cerca de 7% menos que μ0·N·i/L (como diz o texto)', () => {
    const s = criarFonte('solenoide', 0, 0, 0);
    const b = medir([s], 0, 0).total;
    const razao = b.bx / ((MU0 * s.voltas * s.corrente) / SOLENOIDE.comprimento);
    expect(Math.round((1 - razao) * 100)).toBe(7);
    expect(FORMULAS_BASICO).toContain('cerca de 7% menos');
  });

  it('os textos trazem as fórmulas pedidas e os modelos reais', () => {
    expect(EIXOS).toContain('x para a direita');
    expect(EIXOS).toContain('y para cima');
    expect(FORMULAS_BASICO).toContain('B = (μ0/4π) · 2m / r³');
    expect(FORMULAS_BASICO).toContain('B = (μ0/4π) · m / r³');
    expect(FORMULAS_BASICO).toContain('Dobrando a distância, ele fica 8 vezes menor.');
    expect(FORMULAS_BASICO).toContain('B = μ0 · i / (2π · d)');
    expect(FORMULAS_BASICO).toContain('B = μ0 · N · i / (2R)');
    expect(FORMULAS_BASICO).toContain('B = μ0 · N · i / L');
    expect(FORMULAS_BASICO).toContain('dois polos');
    expect(FORMULAS_AVANCADO).toContain('B = (μ0/4π) · [3(m·r̂)r̂ − m] / r³');
    expect(FORMULAS_AVANCADO).toContain('dB = (μ0/4π) · i · (dl × r̂) / r²');
    expect(FORMULAS_AVANCADO).toContain('q · r̂ / r²');
  });
});

describe('A tabela soma exatamente o que o visor mostra', () => {
  function cena() {
    const fio = criarFonte('fio', -0.08, 0.06);
    fio.sentido = -1;
    const espira = criarFonte('espira', 0.1, -0.07, 0.7);
    espira.voltas = 7;
    return [
      criarFonte('barra', 0, 0, 0.3),
      criarFonte('barra', -0.05, -0.09, 2),
      criarFonte('disco', 0.12, 0.08, -1),
      criarFonte('ferradura', -0.14, -0.02, 1.2),
      fio,
      espira,
      criarFonte('solenoide', 0.02, 0.15, -0.4),
    ];
  }
  const terra = campoTerra(37);
  const pontos = [
    [0.05, 0.05],
    [-0.03, 0.11],
    [0.2, -0.15],
    [0.06, -0.03],
    [-0.2, 0.2],
  ];

  it('o total é a soma das linhas, na ordem da tabela', () => {
    const sep = separarFontes(cena(), terra);
    for (const [x, y] of pontos) {
      const d = decomporCampo(sep, x, y);
      expect(d.parcelas).toHaveLength(8);
      let bx = 0;
      let by = 0;
      for (const p of d.parcelas) {
        bx += p.bx;
        by += p.by;
      }
      expect(d.total.bx).toBe(bx);
      expect(d.total.by).toBe(by);
    }
  });

  it('com a sonda de pé, a linha "Total (soma)" é igual ao visor, em todas as unidades', () => {
    const sep = separarFontes(cena(), terra);
    for (const [x, y] of pontos) {
      const m = medirNaSonda(sep, x, y, DE_PE);
      // números: a leitura do visor (µT) é o total da tabela
      expect(m.leitura.bx).toBe(m.total.bx * 1e6);
      expect(m.leitura.by).toBe(m.total.by * 1e6);
      for (const u of Object.keys(UNIDADES)) {
        const t = textosDoCalculo(m, u, DE_PE);
        // o mostrador desenha formatarCampo(leitura, unidade)
        expect(t.total.bx).toBe(formatarCampo(m.leitura.bx, u));
        expect(t.total.by).toBe(formatarCampo(m.leitura.by, u));
        expect(t.visor.b).toBe(formatarCampo(m.leitura.b, u));
        expect(t.modulo.endsWith(`= ${formatarCampo(m.leitura.b, u)}`)).toBe(true);
        expect(t.sonda).toBeNull();
      }
    }
  });

  it('nos eixos da sonda, com ela girada, o painel mostra a conversão com os números do visor', () => {
    const sep = separarFontes(cena(), terra);
    for (const angulo of [-Math.PI / 2, 0.7, 2.5]) {
      const m = medirNaSonda(sep, 0.05, 0.05, angulo, 'sonda');
      expect(sondaDePe(angulo)).toBe(false);
      const t = textosDoCalculo(m, 'mT', angulo, 'sonda');
      expect(t.visor.bx).toBe(formatarCampo(m.leitura.bx, 'mT'));
      expect(t.visor.by).toBe(formatarCampo(m.leitura.by, 'mT'));
      // |B| não depende do giro
      expect(m.leitura.b).toBeCloseTo(Math.hypot(m.total.bx, m.total.by) * 1e6, 9);
      // e as fórmulas da conversão: φ = ângulo da ponta a partir do eixo x
      const phi = Math.PI / 2 - angulo;
      const bx = m.total.bx * 1e6;
      const by = m.total.by * 1e6;
      expect(m.leitura.bx).toBeCloseTo(bx * Math.sin(phi) - by * Math.cos(phi), 9);
      expect(m.leitura.by).toBeCloseTo(bx * Math.cos(phi) + by * Math.sin(phi), 9);
    }
    // sonda padrão (ponta para a esquerda): φ = 180°
    expect(
      textosDoCalculo(medirNaSonda(sep, 0.05, 0.05, -Math.PI / 2, 'sonda'), 'uT', -Math.PI / 2, 'sonda').sonda.phi,
    ).toBe('180,0°');
  });

  it('nos eixos da tela (padrão), o visor é o total da tabela em qualquer giro da sonda', () => {
    const sep = separarFontes(cena(), terra);
    for (const [x, y] of pontos) {
      for (const angulo of [-Math.PI / 2, 0, 0.7, 2.5]) {
        const m = medirNaSonda(sep, x, y, angulo);
        expect(m.leitura.bx).toBe(m.total.bx * 1e6);
        expect(m.leitura.by).toBe(m.total.by * 1e6);
        for (const u of Object.keys(UNIDADES)) {
          const t = textosDoCalculo(m, u, angulo);
          expect(t.total.bx).toBe(formatarCampo(m.leitura.bx, u));
          expect(t.total.by).toBe(formatarCampo(m.leitura.by, u));
          expect(t.visor.b).toBe(formatarCampo(m.leitura.b, u));
          expect(t.sonda).toBeNull(); // sem conversão: os eixos já são os da tabela
          expect(t.eixos).toBe('da tela (x para a direita, y para cima)');
        }
      }
    }
  });

  it('o total é o mesmo campo usado no resto da simulação (linhas, bússolas)', () => {
    const objetos = cena();
    const juntas = montarFontes(objetos, terra);
    const sep = separarFontes(objetos, terra);
    for (const [x, y] of pontos) {
      const m = medirNaSonda(sep, x, y, 0.4);
      const c = campoTotal(juntas, x, y);
      const escala = Math.hypot(c.bx, c.by);
      expect(Math.abs(m.total.bx - c.bx)).toBeLessThan(1e-12 * escala);
      expect(Math.abs(m.total.by + c.by)).toBeLessThan(1e-12 * escala); // y para cima
      const l = leituraDaSonda(c, 0.4);
      expect(m.leitura.b).toBeCloseTo(l.b, 9);
    }
  });
});

describe('Linhas da tabela', () => {
  it('uma linha por fonte, com nomes numerados e a Terra por último', () => {
    const objetos = [criarFonte('barra', 0, 0), criarFonte('fio', 0.1, 0), criarFonte('barra', 0.2, 0)];
    expect(nomesDasFontes(objetos)).toEqual(['Ímã em barra 1', 'Fio com corrente', 'Ímã em barra 2']);
    const sep = separarFontes(objetos, campoTerra(25));
    expect(sep.map((s) => s.nome)).toEqual(['Ímã em barra 1', 'Fio com corrente', 'Ímã em barra 2', 'Campo da Terra']);
    expect(new Set(sep.map((s) => s.cor)).size).toBe(4);
  });

  it('a Terra só entra quando faz parte da medida', () => {
    expect(separarFontes([criarFonte('barra', 0, 0)], null)).toHaveLength(1);
  });

  it('distância em cm (a Terra não tem distância) e |B| com os números substituídos', () => {
    const m = medir([criarFonte('barra', 0, 0, 0)], 0.075, 0, { terra: campoTerra(25) });
    const t = textosDoCalculo(m, 'uT', DE_PE);
    expect(t.linhas[0].distancia).toBe('7,5 cm');
    expect(t.linhas[1].distancia).toBe('—');
    expect(t.modulo).toMatch(/^\|B\| = √\(Bx² \+ By²\) = √\([-\d,.]+² \+ [-\d,.()]+²\) µT = [\d,.]+ µT$/);
  });

  it('sem fontes, o campo é nulo e não há direção', () => {
    const t = textosDoCalculo(medir([], 0, 0), 'G', DE_PE);
    expect(t.linhas).toHaveLength(0);
    expect(t.total.bx).toBe('0 G');
    expect(t.direcao).toMatch(/nulo/);
  });
});

describe('Seletor "Eixos: da tela / da sonda"', () => {
  const ima = () => [criarFonte('barra', 0, 0, 0)]; // horizontal, N à direita
  // a sonda padrão aponta para a esquerda (para o ímã); outras posições também
  const giros = [-Math.PI / 2, 0, 0.9, Math.PI, 2.2];

  it('o padrão é "da tela"', () => {
    const m = medirNaSonda(separarFontes(ima()), 0.1, 0, -Math.PI / 2);
    expect(m.leitura).toEqual(medirNaSonda(separarFontes(ima()), 0.1, 0, -Math.PI / 2, 'tela').leitura);
    expect(Object.keys(EIXOS_VISOR)).toEqual(['tela', 'sonda']);
  });

  it('eixos da tela: ímã com N à direita, sonda no eixo à direita do N → Bx > 0 e By ≈ 0, girando a sonda ou não', () => {
    for (const angulo of giros) {
      const l = medirNaSonda(separarFontes(ima()), 0.1, 0, angulo, 'tela').leitura;
      expect(l.bx).toBeGreaterThan(0);
      expect(Math.abs(l.by)).toBeLessThan(1e-9 * l.bx);
    }
  });

  it('eixos da tela: sonda acima do centro → Bx < 0 e By ≈ 0', () => {
    for (const angulo of giros) {
      const l = medirNaSonda(separarFontes(ima()), 0, -0.1, angulo, 'tela').leitura;
      expect(l.bx).toBeLessThan(0);
      expect(Math.abs(l.by)).toBeLessThan(1e-9 * Math.abs(l.bx));
    }
  });

  it('eixos da sonda: girar muda Bx e By, mas não |B|', () => {
    const leituras = giros.map((a) => medirNaSonda(separarFontes(ima()), 0.1, 0, a, 'sonda').leitura);
    const b0 = leituras[0].b;
    for (const l of leituras) expect(l.b).toBeCloseTo(b0, 9);
    // ponta para a esquerda (padrão): o campo, para a direita, fica em −y da sonda
    expect(leituras[0].by).toBeCloseTo(-b0, 9);
    expect(Math.abs(leituras[0].bx)).toBeLessThan(1e-9 * b0);
    // ponta para cima: eixos da sonda = eixos da tela
    expect(leituras[1].bx).toBeCloseTo(b0, 9);
    // os componentes realmente mudam com o giro
    expect(new Set(leituras.map((l) => l.bx.toFixed(3))).size).toBeGreaterThan(2);
  });

  it('com a sonda de pé, os dois modos mostram o mesmo', () => {
    const campo = { bx: 3e-5, by: -4e-5 };
    const a = leituraNosEixos(campo, 0, 'tela');
    const b = leituraNosEixos(campo, 0, 'sonda');
    expect(b.bx).toBeCloseTo(a.bx, 12);
    expect(b.by).toBeCloseTo(a.by, 12);
    expect(a.by).toBeCloseTo(40, 9); // y da tela para cima
  });

  it('o painel diz qual convenção está em uso', () => {
    const m = medirNaSonda(separarFontes(ima()), 0.1, 0, 0.9, 'sonda');
    const t = textosDoCalculo(m, 'uT', 0.9, 'sonda');
    expect(t.eixos).toBe('da sonda (x perpendicular à haste, y ao longo da haste, para a ponta)');
    expect(t.sonda).not.toBeNull();
  });
});
