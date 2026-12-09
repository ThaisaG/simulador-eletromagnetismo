import { describe, it, expect } from 'vitest';
import {
  MATERIAIS,
  ORDEM_MATERIAIS,
  MS_FERRO,
  CURIE_FERRO,
  FATOR_AMPLIACAO,
  VOLUME_AMOSTRA,
  chiEfetivo,
  criarAmostra,
  comportamento,
  magnetizacao,
  atualizarRemanencia,
  forcaMagnetica,
  campoDoEletroima,
  campoDoDisco,
  esferaDaAmostra,
  campoComAmostras,
  alturaDeEquilibrio,
  alturaPlaca,
} from '../src/modulos/materiais/fisica.js';
import { DESCRICOES, AVISO_AMPLIADO, PERGUNTA, RESPOSTA } from '../src/modulos/materiais/textos.js';

const modulo = (v) => Math.hypot(v.x, v.y);
const modB = (b) => Math.hypot(b.bx, b.by);
const campo = campoDoEletroima(4);
// Ponto à direita do polo N (o ímã ocupa x < 0): a força para o ímã tem x < 0.
const P = { x: 0.03, y: 0 };

describe('Força sobre as amostras', () => {
  const positivos = ORDEM_MATERIAIS.filter((m) => MATERIAIS[m].chi > 0);
  const negativos = ORDEM_MATERIAIS.filter((m) => MATERIAIS[m].chi < 0);

  it('existem materiais dos dois tipos', () => {
    expect(positivos).toEqual(expect.arrayContaining(['ferro', 'aluminio']));
    expect(negativos).toEqual(expect.arrayContaining(['cobre', 'agua', 'bismuto', 'grafite', 'supercondutor']));
  });

  it.each(positivos)('χ > 0 (%s): força atrativa, apontando para o ímã', (m) => {
    const F = forcaMagnetica(criarAmostra(m), campo, P.x, P.y);
    expect(F.x).toBeLessThan(0);
    expect(Math.abs(F.y)).toBeLessThan(Math.abs(F.x) * 1e-6 + 1e-15);
  });

  it.each(negativos)('χ < 0 (%s): força repulsiva, afastando do ímã', (m) => {
    const F = forcaMagnetica(criarAmostra(m), campo, P.x, P.y);
    expect(F.x).toBeGreaterThan(0);
  });

  it('a força também se inverte em outros pontos ao redor do ímã', () => {
    for (const [x, y] of [[0.02, 0.015], [0.04, -0.02], [-0.035, 0.04]]) {
      const Ffe = forcaMagnetica(criarAmostra('aluminio'), campo, x, y);
      const Fbi = forcaMagnetica(criarAmostra('bismuto'), campo, x, y);
      // Atração aponta para onde |B| cresce; repulsão, para o lado oposto.
      expect(Ffe.x * Fbi.x + Ffe.y * Fbi.y).toBeLessThan(0);
    }
  });

  it('a força some sem corrente e cresce com B² nos materiais lineares', () => {
    const a = criarAmostra('aluminio');
    expect(modulo(forcaMagnetica(a, campoDoEletroima(0), P.x, P.y))).toBe(0);
    const f2 = modulo(forcaMagnetica(a, campoDoEletroima(2), P.x, P.y));
    const f4 = modulo(forcaMagnetica(a, campoDoEletroima(4), P.x, P.y));
    expect(f4 / f2).toBeCloseTo(4, 3);
  });

  it('a ampliação multiplica só para/dia, nunca o ferro', () => {
    const al = criarAmostra('aluminio');
    const fe = criarAmostra('ferro');
    const r = forcaMagnetica(al, campo, P.x, P.y, { ampliar: true }).x / forcaMagnetica(al, campo, P.x, P.y).x;
    expect(r).toBeCloseTo(FATOR_AMPLIACAO, 6);
    expect(forcaMagnetica(fe, campo, P.x, P.y, { ampliar: true }).x).toBeCloseTo(forcaMagnetica(fe, campo, P.x, P.y).x, 12);
  });

  it('o ferro sente uma força milhares de vezes maior que o alumínio', () => {
    const ffe = modulo(forcaMagnetica(criarAmostra('ferro'), campo, P.x, P.y));
    const fal = modulo(forcaMagnetica(criarAmostra('aluminio'), campo, P.x, P.y));
    expect(ffe / fal).toBeGreaterThan(1000);
  });
});

describe('Saturação do ferro', () => {
  const ferro = () => criarAmostra('ferro');

  it('com campo fraco, M é linear em B (χ efetivo ≈ 3 para uma esfera)', () => {
    const a = ferro();
    const m1 = magnetizacao(a, { bx: 1e-4, by: 0 });
    const m2 = magnetizacao(a, { bx: 2e-4, by: 0 });
    expect(m2.x / m1.x).toBeCloseTo(2, 6);
    expect(chiEfetivo(MATERIAIS.ferro.chi)).toBeGreaterThan(2.9);
    expect(chiEfetivo(MATERIAIS.ferro.chi)).toBeLessThan(3);
  });

  it('com campo forte, M para de crescer em Ms', () => {
    const a = ferro();
    const m1 = magnetizacao(a, { bx: 2, by: 0 });
    const m2 = magnetizacao(a, { bx: 4, by: 0 });
    expect(modulo(m1)).toBeCloseTo(MS_FERRO, 0);
    expect(modulo(m2)).toBeCloseTo(MS_FERRO, 0);
  });

  it('nunca passa de Ms, em qualquer direção', () => {
    const a = ferro();
    for (const ang of [0, 1, 2, 3, 4, 5]) {
      for (const b of [0.01, 0.5, 3, 50]) {
        const M = magnetizacao(a, { bx: b * Math.cos(ang), by: b * Math.sin(ang) });
        expect(modulo(M)).toBeLessThanOrEqual(MS_FERRO * (1 + 1e-9));
      }
    }
  });

  it('em contato com o eletroímã a 10 A, o ferro fica saturado', () => {
    const c = campoDoEletroima(10);
    const M = magnetizacao(ferro(), c(0.0095, 0));
    expect(modulo(M) / MS_FERRO).toBeGreaterThan(0.99);
  });

  it('acima da temperatura de Curie, o ferro vira paramagnético', () => {
    const a = ferro();
    a.temperaturaFerro = CURIE_FERRO + 30;
    expect(comportamento(a).classe).toBe('para');
    const M = magnetizacao(a, { bx: 0.1, by: 0 });
    expect(modulo(M)).toBeLessThan(MS_FERRO * 1e-3);
    expect(forcaMagnetica(a, campo, P.x, P.y).x).toBeLessThan(0);
  });
});

describe('Magnetização que fica (remanência)', () => {
  function magnetizarERetirar(tipo) {
    const a = criarAmostra('ferro');
    a.tipoFerro = tipo;
    atualizarRemanencia(a, { bx: 0.5, by: 0 });
    return modulo(magnetizacao(a, { bx: 0, by: 0 }));
  }

  it('o aço fica magnetizado; o ferro doce quase não', () => {
    const aco = magnetizarERetirar('aco');
    const doce = magnetizarERetirar('doce');
    expect(aco).toBeGreaterThan(0.3 * MS_FERRO);
    expect(doce).toBeLessThan(0.05 * MS_FERRO);
  });

  it('o alumínio não fica magnetizado ao sair do campo', () => {
    const a = criarAmostra('aluminio');
    atualizarRemanencia(a, { bx: 0.5, by: 0 });
    expect(modulo(magnetizacao(a, { bx: 0, by: 0 }))).toBe(0);
  });
});

describe('Campo dentro das amostras', () => {
  it('no supercondutor abaixo de Tc, B = 0 por dentro', () => {
    const a = criarAmostra('supercondutor');
    const pos = { x: 0, y: -0.03 };
    const c = campoComAmostras(campoDoDisco, [esferaDaAmostra(a, campoDoDisco, pos)]);
    expect(modB(c(pos.x, pos.y))).toBeLessThan(1e-9);
    expect(modB(campoDoDisco(pos.x, pos.y))).toBeGreaterThan(0.01);
  });

  it('no ferro (sem saturar), o campo interno é ≈ 3× o externo', () => {
    const a = criarAmostra('ferro');
    const pos = { x: 0.05, y: 0 };
    const c0 = campoDoEletroima(0.5);
    const c = campoComAmostras(c0, [esferaDaAmostra(a, c0, pos)]);
    expect(modB(c(pos.x, pos.y)) / modB(c0(pos.x, pos.y))).toBeCloseTo(3, 1);
  });

  it('no alumínio e no cobre o campo quase não muda', () => {
    for (const m of ['aluminio', 'cobre']) {
      const pos = { x: 0.03, y: 0 };
      const c = campoComAmostras(campo, [esferaDaAmostra(criarAmostra(m), campo, pos)]);
      expect(modB(c(pos.x, pos.y)) / modB(campo(pos.x, pos.y))).toBeCloseTo(1, 4);
    }
  });
});

describe('Levitação', () => {
  it('o supercondutor flutua abaixo de Tc e cai acima', () => {
    const a = criarAmostra('supercondutor');
    a.temperaturaSuper = 77;
    const h = alturaDeEquilibrio(a);
    expect(h).toBeGreaterThan(0.01);
    a.temperaturaSuper = 120;
    expect(alturaDeEquilibrio(a)).toBeNull();
  });

  it('o grafite pirolítico levita sobre a grade de neodímio; os outros não', () => {
    expect(alturaPlaca('grafite')).toBeGreaterThan(0.0003);
    expect(alturaPlaca('bismuto')).toBeNull();
    expect(alturaPlaca('cobre')).toBeNull();
    expect(alturaPlaca('aluminio')).toBeNull();
  });
});

describe('Textos', () => {
  it('aviso de ampliação com o texto pedido', () => {
    expect(AVISO_AMPLIADO).toBe(
      'Efeito ampliado para ficar visível: na realidade, é milhares de vezes mais fraco que no ferro.',
    );
  });

  it('há uma descrição para cada tipo de material e a pergunta com resposta', () => {
    for (const k of ['ferro', 'para', 'dia', 'super']) {
      expect(DESCRICOES[k].titulo.length).toBeGreaterThan(5);
      expect(DESCRICOES[k].texto.length).toBeGreaterThan(100);
    }
    expect(PERGUNTA).toMatch(/alumínio/);
    expect(RESPOSTA).toMatch(/milhares de vezes/);
  });

  it('volume da amostra coerente com o raio de 8 mm', () => {
    expect(VOLUME_AMOSTRA).toBeCloseTo((4 / 3) * Math.PI * 0.008 ** 3, 12);
  });
});
