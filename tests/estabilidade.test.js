import { describe, it, expect } from 'vitest';
import { criarIma } from '../src/modulos/campo-magnetico/imas.js';
import {
  MESA,
  calcularForcas,
  contatosEntre,
  passoMesa,
  sobreposicaoEntre,
} from '../src/modulos/campo-magnetico/interacao.js';
import { quebrar, separarComFolga } from '../src/modulos/campo-magnetico/quebrar.js';

let id = 20000;
const novoId = () => id++;
const angulo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LIMITES = { x0: -0.2, y0: -0.13, x1: 0.2, y1: 0.13 };
/** Sobreposição tolerada (m): bem menor que um pixel na tela. */
const SOBREPOSICAO_MAXIMA = 0.0002;

/** Corta como na tela: pedaços com folga, já nas posições afastadas. */
function cortar(ima, corte) {
  const { pedacos, afastar } = quebrar(ima, corte, novoId);
  separarComFolga(pedacos, afastar, undefined, (a, b) => contatosEntre(a, b).length > 0);
  pedacos.forEach((p, k) => Object.assign(p, afastar[k]));
  return pedacos;
}

/**
 * Roda a mesa por `segundos`, quadro a quadro (60 por segundo). Devolve as
 * velocidades, quando tudo parou de vez (ou null) e o maior giro visto.
 */
function simular(imas, segundos = 10, opcoes = {}) {
  const mov = new Map();
  let parou = null;
  let giroMaximo = 0;
  const historico = [];
  for (let i = 0; i < segundos * 60; i++) {
    const r = passoMesa(imas, mov, 1 / 60, { limites: LIMITES, ...opcoes });
    if (r.movendo) parou = null;
    else parou ??= (i + 1) / 60;
    for (const v of mov.values()) giroMaximo = Math.max(giroMaximo, Math.abs(v.w));
    historico.push(imas.map((ima) => ima.angulo));
  }
  return { mov, parou, giroMaximo, historico };
}

function piorSobreposicao(imas) {
  let pior = 0;
  for (let i = 0; i < imas.length; i++) {
    for (let j = i + 1; j < imas.length; j++) pior = Math.max(pior, sobreposicaoEntre(imas[i], imas[j]));
  }
  return pior;
}

const parados = (mov) => [...mov.values()].every((v) => v.vx === 0 && v.vy === 0 && v.w === 0);

describe('Rotação: o ímã gira, se alinha e para', () => {
  for (const [nome, tipo, campo, inicio] of [
    ['barra, 10 mT, a 90°', 'barra', 0.01, 0],
    ['barra, 2 mT, a 90°', 'barra', 0.002, 0],
    ['barra, 10 mT, quase ao contrário (160°)', 'barra', 0.01, Math.PI / 2 + 2.8],
    ['disco, 5 mT, a 33°', 'disco', 0.005, Math.PI / 2 - 0.57],
  ]) {
    it(`um ímã livre num campo uniforme se alinha e para em poucos segundos (${nome})`, () => {
      const ima = criarIma(tipo, 0.01, -0.02, inicio, 1);
      const uniforme = () => ({ bx: 0, by: campo }); // campo para +y
      const { mov, parou, historico } = simular([ima], 10, { campoExterno: uniforme });
      expect(parou).not.toBeNull();
      expect(parou).toBeLessThan(3); // para em poucos segundos
      expect(parados(mov)).toBe(true); // assentou: velocidade e giro zerados
      expect(Math.abs(angulo(ima.angulo - Math.PI / 2))).toBeLessThan((5 * Math.PI) / 180);
      // oscila no máximo um pouco: não passa do alinhamento mais que 10°
      const lado = Math.sign(angulo(inicio - Math.PI / 2));
      const passou = Math.max(0, ...historico.map(([a]) => -lado * angulo(a - Math.PI / 2)));
      expect(passou).toBeLessThan((10 * Math.PI) / 180);
      // e não se desloca (num campo uniforme não há força)
      expect(Math.hypot(ima.x - 0.01, ima.y + 0.02)).toBeLessThan(0.0001);
    });
  }

  it('um ímã nunca sofre torque nem força do próprio campo', () => {
    for (const tipo of ['barra', 'disco', 'ferradura']) {
      const ima = criarIma(tipo, 0.02, 0.01, 0.9, 1);
      const f = calcularForcas([ima]).porIma.get(ima);
      expect(f).toMatchObject({ fx: 0, fy: 0, tau: 0 });
      // e nem os pedaços de um ímã quebrado sobre si mesmos
      for (const p of cortar(criarIma(tipo, 0, 0, 0.4, 1), tipo === 'ferradura' ? 'perna-norte' : 'atravessando')) {
        expect(calcularForcas([p]).porIma.get(p)).toMatchObject({ fx: 0, fy: 0, tau: 0 });
      }
    }
  });

  it('a força entre dois ímãs é igual e oposta, também perto e para pedaços leves (o par grudado não gira sozinho)', () => {
    const [perna, resto] = cortar(criarIma('ferradura', 0, 0, 0, 1), 'perna-norte');
    const { mov, parou } = simular([perna, resto], 6);
    expect(parou).not.toBeNull();
    expect(parados(mov)).toBe(true);
  });
});

describe('Colisão: retângulos orientados, encostados face com face', () => {
  it('dois pedaços que se atraem terminam encostados, sem sobreposição e parados', () => {
    for (const inclinacao of [0, 0.7, 2.4]) {
      const [a, b] = cortar(criarIma('barra', 0.01, 0.02, inclinacao, 1), 'atravessando');
      const { mov, parou } = simular([a, b], 6);
      expect(parou).not.toBeNull();
      expect(parados(mov)).toBe(true);
      expect(contatosEntre(a, b).length).toBeGreaterThanOrEqual(2); // face com face: dois pontos
      expect(sobreposicaoEntre(a, b)).toBeLessThan(SOBREPOSICAO_MAXIMA);
      // voltam a formar uma barra: alinhados e um na ponta do outro
      expect(Math.abs(angulo(a.angulo - b.angulo))).toBeLessThan(0.01);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(0.04, 3);
    }
  });

  it('ímãs lado a lado com polos invertidos se grudam pela face comprida, N ao lado de S', () => {
    const a = criarIma('barra', 0, 0, 0, 1);
    const b = criarIma('barra', 0.004, 0.03, Math.PI, 1); // ao contrário, 1 cm de folga
    const { mov, parou } = simular([a, b], 6);
    expect(parou).not.toBeNull();
    expect(parados(mov)).toBe(true);
    expect(sobreposicaoEntre(a, b)).toBeLessThan(SOBREPOSICAO_MAXIMA);
    expect(contatosEntre(a, b).length).toBeGreaterThanOrEqual(2);
    // continuam paralelos e ao contrário, a uma largura (2 cm) um do outro
    expect(Math.abs(angulo(b.angulo - a.angulo - Math.PI))).toBeLessThan(0.02);
    expect(Math.abs(angulo(a.angulo))).toBeLessThan(0.05);
    expect(Math.abs(b.y - a.y)).toBeCloseTo(0.02, 3);
  });

  it('pedaços sobrepostos (logo depois de um corte) se separam suavemente', () => {
    const [a, b] = quebrar(criarIma('barra', 0, 0, 0.3, 1), 'atravessando', novoId).pedacos;
    // empurra um sobre o outro: 3 mm de sobreposição
    b.x -= 0.003 * Math.cos(0.3);
    b.y -= 0.003 * Math.sin(0.3);
    expect(sobreposicaoEntre(a, b)).toBeGreaterThan(0.0025);
    const mov = new Map();
    let antes = { a: { ...a }, b: { ...b } };
    for (let i = 0; i < 120; i++) {
      passoMesa([a, b], mov, 1 / 60);
      // suavemente: pouco movimento a cada quadro (no máximo 2 mm)
      expect(Math.hypot(a.x - antes.a.x, a.y - antes.a.y)).toBeLessThan(0.002);
      expect(Math.hypot(b.x - antes.b.x, b.y - antes.b.y)).toBeLessThan(0.002);
      antes = { a: { ...a }, b: { ...b } };
    }
    expect(sobreposicaoEntre(a, b)).toBeLessThan(SOBREPOSICAO_MAXIMA);
  });

  it('um ímã largado em cima de outro é separado até não haver sobreposição', () => {
    for (const tipo of ['barra', 'disco', 'ferradura']) {
      const a = criarIma(tipo, 0, 0, 0, 1);
      const b = criarIma('barra', 0.005, 0.004, 1, 1);
      simular([a, b], 4);
      expect(piorSobreposicao([a, b]), tipo).toBeLessThan(SOBREPOSICAO_MAXIMA);
    }
  });
});

describe('Estabilidade: 10 segundos de simulação', () => {
  const cenas = {
    'barra cortada em 4 pedaços': () =>
      cortar(criarIma('barra', 0, 0, 0.2, 1), 'atravessando').flatMap((p) => cortar(p, 'atravessando')),
    'barra cortada ao longo e atravessando': () =>
      cortar(criarIma('barra', 0, 0, 0, 1), 'ao-longo').flatMap((p) => cortar(p, 'atravessando')),
    'ferradura cortada e uma barra perto': () => [
      ...cortar(criarIma('ferradura', -0.03, 0, 0.3, 1), 'perna-sul'),
      criarIma('barra', 0.06, 0.03, 2, 1),
    ],
    'vários ímãs e pedaços de disco': () => [
      ...cortar(criarIma('disco', 0, 0, 0, 1), 'atravessando'),
      ...cortar(criarIma('disco', 0.05, 0.02, 1, 1), 'ao-longo'),
      criarIma('barra', -0.07, -0.03, 0.5, 1),
      criarIma('ferradura', 0.02, -0.07, 3, 1),
    ],
  };
  for (const [nome, montar] of Object.entries(cenas)) {
    it(`nenhum par de ímãs fica sobreposto e tudo para: ${nome}`, () => {
      const imas = montar();
      const { mov, parou, giroMaximo } = simular(imas, 10);
      expect(piorSobreposicao(imas)).toBeLessThan(SOBREPOSICAO_MAXIMA);
      expect(parou).not.toBeNull(); // nada fica girando sem parar
      expect(parados(mov)).toBe(true);
      expect(giroMaximo).toBeLessThanOrEqual(MESA.giroMaximo);
      for (const ima of imas) expect(Number.isFinite(ima.x + ima.y + ima.angulo)).toBe(true);
    }, 30000);
  }
});
