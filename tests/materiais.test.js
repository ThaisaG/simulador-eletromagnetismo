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
  ELETROIMA,
  ehAmpliado,
  ehFerromagnetico,
  forcaAbaixoDeTc,
  forcasNoArco,
  passoPendulo,
  posicaoAmostra,
  CAMPO_NA_FACE_NEODIMIO,
  IMA_NEODIMIO,
  campoDoNeodimio,
  esferaTocaNeodimio,
  clipeGrudado,
  forcaNoClipe,
  massaAmostra,
} from '../src/modulos/materiais/fisica.js';
import { DESCRICOES, AVISO_AMPLIADO, PERGUNTA, RESPOSTA, NOTA_NEODIMIO, mensagemPassouCurie } from '../src/modulos/materiais/textos.js';
import { resultadoDaForca, formatarNewtons, LIMIAR_GRAUS } from '../src/modulos/materiais/cena.js';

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

  it('acima da temperatura de Curie, o ferro vira paramagnético (lei de Curie–Weiss)', () => {
    const a = ferro();
    a.temperaturaFerro = 1000;
    const c = comportamento(a);
    expect(c.classe).toBe('para');
    expect(c.chi).toBeCloseTo(MATERIAIS.ferro.curie / (1000 - CURIE_FERRO), 12);
    expect(c.chi).toBeLessThan(0.02);
    const M = magnetizacao(a, { bx: 0.1, by: 0 });
    expect(modulo(M)).toBeLessThan(MS_FERRO * 1e-3);
    expect(forcaMagnetica(a, campo, P.x, P.y).x).toBeLessThan(0); // ainda atraído, fraco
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

describe('Pêndulo de Curie: a amostra solta ao passar de Tc e volta a encostar ao esfriar', () => {
  const corrente = ELETROIMA.corrente.padrao;
  const campoPadrao = campoDoEletroima(corrente);
  /** Simula `segundos` de pêndulo, com a ampliação ligada (como na cena). */
  function simular(a, segundos = 15) {
    for (let t = 0; t < segundos; t += 0.002) passoPendulo(a, campoPadrao, 0.002, { ampliar: true });
    return a;
  }
  const FERROS = ['ferro', 'niquel', 'cobalto', 'gadolinio', 'magnetita', 'neodimio'];

  it('a corrente padrão da cena é 2 A', () => {
    expect(corrente).toBe(2);
  });

  it('ferro a 25 °C encosta no ímã', () => {
    const a = criarAmostra('ferro', 0.05);
    a.temperaturaFerro = 25;
    simular(a);
    expect(a.contato).toBe(true);
    // presa porque a atração, ao longo do arco, vence o peso
    expect(a.forcasContato.magnetica).toBeGreaterThan(a.forcasContato.peso);
  });

  it('ferro a 1000 °C se solta e volta a pender do fio, longe do ímã', () => {
    const a = simular(criarAmostra('ferro', 0.05));
    expect(a.contato).toBe(true);
    const thetaContato = a.theta;
    a.temperaturaFerro = 1000;
    simular(a);
    expect(a.contato).toBe(false);
    expect(a.theta).toBeGreaterThan(thetaContato + 0.2); // afastou-se do ímã
    expect(Math.abs(a.omega)).toBeLessThan(0.05); // parou de balançar
  });

  it('ferro resfriado de 1000 °C para 25 °C volta a encostar', () => {
    const a = simular(criarAmostra('ferro', 0.05));
    a.temperaturaFerro = 1000;
    simular(a);
    expect(a.contato).toBe(false);
    a.temperaturaFerro = 25;
    simular(a);
    expect(a.contato).toBe(true);
  });

  it.each(FERROS)('%s: encosta frio, solta quente e volta a encostar ao esfriar', (m) => {
    const t = MATERIAIS[m].temperatura;
    const a = criarAmostra(m, 0.05);
    expect(a.temperaturaFerro).toBe(t.padrao);
    expect(MATERIAIS[m].tc).toBeGreaterThan(t.padrao);
    simular(a);
    expect(a.contato).toBe(true);
    a.temperaturaFerro = t.max;
    simular(a);
    expect(a.contato).toBe(false);
    a.temperaturaFerro = t.padrao;
    simular(a);
    expect(a.contato).toBe(true);
  });

  it.each(FERROS)('%s: acima de Tc não é ampliado e a atração cai pelo menos 100 vezes', (m) => {
    expect(ehFerromagnetico(m)).toBe(true);
    const a = criarAmostra(m, 0.05);
    a.temperaturaFerro = MATERIAIS[m].temperatura.max;
    expect(ehAmpliado(a)).toBe(false);
    const p = { x: 0.012, y: 0 };
    const quente = forcaMagnetica(a, campoPadrao, p.x, p.y, { ampliar: true });
    expect(quente).toEqual(forcaMagnetica(a, campoPadrao, p.x, p.y));
    const fria = forcaAbaixoDeTc(a, campoPadrao, p.x, p.y);
    expect(modulo(fria) / modulo(quente)).toBeGreaterThan(100);
  });

  it('a ampliação continua valendo para alumínio, cobre, água, bismuto e grafite', () => {
    for (const m of ['aluminio', 'cobre', 'agua', 'bismuto', 'grafite']) expect(ehAmpliado(criarAmostra(m))).toBe(true);
    expect(ehAmpliado(criarAmostra('supercondutor'))).toBe(false);
  });

  it('o contato não prende para sempre: com a corrente desligada, a amostra solta', () => {
    const a = simular(criarAmostra('ferro', 0.05));
    expect(a.contato).toBe(true);
    for (let t = 0; t < 5; t += 0.002) passoPendulo(a, campoDoEletroima(0), 0.002);
    expect(a.contato).toBe(false);
  });

  it('forças ao longo do arco: o peso puxa de volta para a vertical', () => {
    const a = criarAmostra('ferro', 0.05);
    a.theta = -0.4;
    expect(forcasNoArco(a, { x: 0, y: 0 }).peso).toBeGreaterThan(0);
    expect(forcasNoArco(a, { x: -1, y: 0 }).magnetica).toBeLessThan(0); // para o ímã (θ diminui)
  });

  it('ímã de neodímio aquecido acima de Tc e resfriado longe de outros ímãs não volta a ser ímã', () => {
    const a = criarAmostra('neodimio', 0.05);
    const semCampo = { bx: 0, by: 0 };
    // antes: é um ímã (tem magnetização própria, Br ≈ 1,2 T, mesmo sem campo)
    expect(a.imantado).toBe(true);
    expect(modulo(magnetizacao(a, semCampo))).toBeCloseTo(MATERIAIS.neodimio.br / 4e-7 / Math.PI, -3);
    // aquecido acima de Tc, longe de ímãs
    a.temperaturaFerro = MATERIAIS.neodimio.tc + 50;
    atualizarRemanencia(a, semCampo);
    expect(a.imantado).toBe(false);
    // resfriado, ainda longe de ímãs
    a.temperaturaFerro = 20;
    for (let i = 0; i < 100; i++) atualizarRemanencia(a, semCampo);
    expect(a.imantado).toBe(false);
    expect(modulo(magnetizacao(a, semCampo))).toBe(0);
    // e nem o eletroímã no máximo o magnetiza de novo (seriam precisos uns 3 T)
    const forte = campoDoEletroima(ELETROIMA.corrente.max);
    const p = posicaoAmostra(a);
    atualizarRemanencia(a, forte(0.0095, 0));
    expect(modulo(magnetizacao(a, semCampo))).toBe(0);
    expect(p).toBeTruthy();
  });

  it('a comparação "abaixo de Tc" usa o ímã de neodímio como era antes de aquecer', () => {
    const a = criarAmostra('neodimio', 0.05);
    const p = { x: 0.03, y: 0 };
    const antes = modulo(forcaMagnetica(a, campoPadrao, p.x, p.y));
    a.temperaturaFerro = 400;
    atualizarRemanencia(a, campoPadrao(p.x, p.y));
    expect(modulo(forcaAbaixoDeTc(a, campoPadrao, p.x, p.y))).toBeCloseTo(antes, 6);
  });
});

describe('Ímã de neodímio em bloco e teste do clipe', () => {
  it('o campo junto à face N é realista (cerca de 0,5 T) e bate com a fórmula exata no eixo', () => {
    expect(CAMPO_NA_FACE_NEODIMIO).toBeGreaterThan(0.4);
    expect(CAMPO_NA_FACE_NEODIMIO).toBeLessThan(0.6);
    // prisma magnetizado ao longo do eixo (lados a × b, comprimento L), no eixo, a z da face
    const { comprimento: L, altura: a, profundidade: b, br } = IMA_NEODIMIO;
    const termo = (z) => Math.atan((a * b) / (2 * z * Math.sqrt(4 * z * z + a * a + b * b)));
    for (const z of [0.001, 0.005, 0.02]) {
      const exato = (br / Math.PI) * (termo(z) - termo(z + L));
      expect(campoDoNeodimio(z, 0).bx).toBeCloseTo(exato, 4);
      expect(Math.abs(campoDoNeodimio(z, 0).by)).toBeLessThan(1e-9);
    }
  });

  it('com o ímã de neodímio, o ferro é atraído, o bismuto repelido e o cobre quase nada', () => {
    const passo = (m) => {
      const a = criarAmostra(m, IMA_NEODIMIO.distancia.padrao);
      let F = { x: 0, y: 0 };
      for (let t = 0; t < 8; t += 0.002) F = passoPendulo(a, campoDoNeodimio, 0.002, { toca: esferaTocaNeodimio });
      return resultadoDaForca(F, massaAmostra(a) * 9.8, a.contato);
    };
    expect(passo('ferro')).toBe('atraida');
    expect(passo('aluminio')).toBe('atraida');
    expect(passo('bismuto')).toBe('repelida');
    expect(passo('supercondutor')).toBe('repelida');
    expect(passo('cobre')).toBe('nada');
  });

  it('a amostra encosta no ímã de neodímio sem entrar nele', () => {
    const a = criarAmostra('ferro', IMA_NEODIMIO.distancia.padrao);
    for (let t = 0; t < 5; t += 0.002) passoPendulo(a, campoDoNeodimio, 0.002, { toca: esferaTocaNeodimio });
    expect(a.contato).toBe(true);
    const p = posicaoAmostra(a);
    expect(esferaTocaNeodimio(p.x, p.y, 0.0079)).toBe(false);
    expect(esferaTocaNeodimio(p.x, p.y, 0.0081)).toBe(true);
  });

  function magnetizarEAfastar(tipo) {
    const a = criarAmostra('ferro', IMA_NEODIMIO.distancia.padrao);
    a.tipoFerro = tipo;
    for (let t = 0; t < 3; t += 0.002) passoPendulo(a, campoDoNeodimio, 0.002, { toca: esferaTocaNeodimio });
    // afasta o ímã até o fim do controle
    a.px = IMA_NEODIMIO.distancia.max;
    a.theta = 0;
    a.omega = 0;
    a.contato = false;
    for (let t = 0; t < 3; t += 0.002) passoPendulo(a, campoDoNeodimio, 0.002, { toca: esferaTocaNeodimio });
    return a;
  }

  it('perto do ímã, os dois ferros seguram o clipe', () => {
    for (const tipo of ['aco', 'doce']) {
      const a = criarAmostra('ferro', IMA_NEODIMIO.distancia.padrao);
      a.tipoFerro = tipo;
      for (let t = 0; t < 3; t += 0.002) passoPendulo(a, campoDoNeodimio, 0.002, { toca: esferaTocaNeodimio });
      expect(clipeGrudado(a, campoDoNeodimio, posicaoAmostra(a))).toBe(true);
    }
  });

  it('com o ímã afastado, o aço ainda segura o clipe; o ferro doce não', () => {
    const aco = magnetizarEAfastar('aco');
    const doce = magnetizarEAfastar('doce');
    expect(clipeGrudado(aco, campoDoNeodimio, posicaoAmostra(aco))).toBe(true);
    expect(clipeGrudado(doce, campoDoNeodimio, posicaoAmostra(doce))).toBe(false);
  });

  it('com o eletroímã desligado, o aço segura o clipe e o ferro doce não', () => {
    const desligado = campoDoEletroima(0);
    for (const [tipo, segura] of [['aco', true], ['doce', false]]) {
      const a = criarAmostra('ferro', 0.025);
      a.tipoFerro = tipo;
      for (let t = 0; t < 3; t += 0.002) passoPendulo(a, campoDoEletroima(ELETROIMA.corrente.padrao), 0.002);
      for (let t = 0; t < 3; t += 0.002) passoPendulo(a, desligado, 0.002);
      expect(clipeGrudado(a, desligado, posicaoAmostra(a))).toBe(segura);
      // e o clipe, longe da amostra, não sente nada sem ela
      const F = forcaNoClipe(criarAmostra('aluminio'), desligado, posicaoAmostra(a), { x: 0.05, y: 0 });
      expect(F).toEqual({ x: 0, y: 0 });
    }
  });
});

describe('Selo do resultado e força em newtons', () => {
  const peso = 0.1;
  it('segue o sinal da força (o ímã fica à esquerda) e o limiar de 1°', () => {
    expect(resultadoDaForca({ x: -0.01, y: 0 }, peso)).toBe('atraida');
    expect(resultadoDaForca({ x: 0.01, y: 0 }, peso)).toBe('repelida');
    const limiar = peso * Math.tan((LIMIAR_GRAUS * Math.PI) / 180);
    expect(resultadoDaForca({ x: 0.9 * limiar, y: 0 }, peso)).toBe('nada');
    expect(resultadoDaForca({ x: -1.1 * limiar, y: 0 }, peso)).toBe('atraida');
    expect(resultadoDaForca({ x: 0, y: 0 }, peso, true)).toBe('atraida');
  });

  it('a força aparece em newtons', () => {
    expect(formatarNewtons(0.23)).toBe('0,23 N');
    expect(formatarNewtons(32.1)).toBe('32,1 N');
    expect(formatarNewtons(0.0023)).toBe('2,3 × 10⁻³ N');
    expect(formatarNewtons(1.4e-7)).toBe('1,4 × 10⁻⁷ N');
    expect(formatarNewtons(9.96e-5)).toBe('1,0 × 10⁻⁴ N');
  });

  it('a mensagem de Curie concorda com o material', () => {
    expect(mensagemPassouCurie(MATERIAIS.ferro.nomeNaFrase)).toBe('Passou da temperatura de Curie: o ferro deixou de ser atraído com força');
    expect(mensagemPassouCurie(MATERIAIS.magnetita.nomeNaFrase)).toMatch(/a magnetita deixou de ser atraída com força/);
  });

  it('o texto sobre neodímio cita as demonstrações reais do bismuto e do grafite', () => {
    expect(NOTA_NEODIMIO).toMatch(/bismuto/);
    expect(NOTA_NEODIMIO).toMatch(/grafite pirolítico/);
  });
});
