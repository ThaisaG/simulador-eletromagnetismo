import { describe, it, expect, vi, afterEach } from 'vitest';
import { criarIma } from '../src/modulos/campo-magnetico/imas.js';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { montarFontes } from '../src/modulos/campo-magnetico/fontes.js';
import {
  MESA,
  bolasNoMundo,
  corpoDoIma,
  calcularForcas,
  contatosEntre,
  passoMesa,
} from '../src/modulos/campo-magnetico/interacao.js';
import { quebrar, separarComFolga } from '../src/modulos/campo-magnetico/quebrar.js';

let id = 9000;
const novoId = () => id++;
const finito = (...vs) => vs.every(Number.isFinite);

afterEach(() => vi.restoreAllMocks());

/** Quebra como a simulação faz: pedaços já afastados e com folga. */
function quebrarComoNaTela(ima, corte) {
  const { pedacos, afastar } = quebrar(ima, corte, novoId);
  separarComFolga(pedacos, afastar, undefined, (a, b) => contatosEntre(a, b).length > 0);
  return { pedacos, afastar };
}

function tudoFinito(imas, mov) {
  for (const p of imas) if (!finito(p.x, p.y, p.angulo, p.momento ?? 1)) return false;
  for (const v of mov.values()) if (!finito(v.vx, v.vy, v.w)) return false;
  return true;
}

/** O campo em todos os pontos de uma grade (como a das bússolas). */
function campoNaGrade(fontes, passo = 0.01, meio = 0.12) {
  const valores = [];
  for (let x = -meio; x <= meio + 1e-9; x += passo)
    for (let y = -meio; y <= meio + 1e-9; y += passo) valores.push(campoTotal(fontes, x, y));
  return valores;
}

describe('Robustez: quebrar com a interação ligada', () => {
  it('os pedaços nascem separados por uma folga, sem se sobrepor', () => {
    for (const tipo of ['barra', 'disco', 'ferradura']) {
      for (const corte of ['ao-longo', 'atravessando']) {
        let r;
        try {
          r = quebrarComoNaTela(criarIma(tipo, 0, 0, 0.3, 1), corte);
        } catch {
          continue; // corte que não existe para essa forma
        }
        if (r.pedacos.length !== 2) continue;
        const [a, b] = r.pedacos;
        const sobrepostos = contatosEntre(a, b).filter((c) => c.prof > 0);
        expect(sobrepostos, `${tipo} ${corte}`).toEqual([]);
      }
    }
  });

  it('quebrar um ímã ao longo dos polos não gera NaN, mesmo com passos de tempo nulos', () => {
    for (const tipo of ['barra', 'disco']) {
      const { pedacos } = quebrarComoNaTela(criarIma(tipo, 0, 0, 0, 1), 'ao-longo');
      const mov = new Map();
      const limites = { x0: -0.15, y0: -0.1, x1: 0.15, y1: 0.1 };
      for (let i = 0; i < 600; i++) {
        // de vez em quando um quadro chega com dt = 0 (como ao acordar a mesa)
        const dt = i % 7 === 0 ? 0 : 1 / 60;
        const r = passoMesa(pedacos, mov, dt, { limites });
        for (const f of r.forcas.porIma.values()) expect(finito(f.fx, f.fy, f.tau)).toBe(true);
        expect(tudoFinito(pedacos, mov)).toBe(true);
      }
      // e de novo partindo em pedaços menores
      const novos = pedacos.flatMap((p) => quebrarComoNaTela(p, 'ao-longo').pedacos);
      const mov2 = new Map();
      for (let i = 0; i < 600; i++) passoMesa(novos, mov2, i % 5 === 0 ? 0 : 1 / 60, { limites });
      expect(tudoFinito(novos, mov2)).toBe(true);
    }
  });

  it('pedaços encostados não viram NaN quando a mesa acorda com dt = 0 (o erro relatado)', () => {
    const { pedacos } = quebrarComoNaTela(criarIma('barra', 0, 0, 0, 1), 'atravessando');
    const mov = new Map();
    for (let i = 0; i < 180; i++) passoMesa(pedacos, mov, 1 / 60);
    expect(contatosEntre(pedacos[0], pedacos[1]).length).toBeGreaterThan(0); // se encostaram
    passoMesa(pedacos, mov, 0);
    passoMesa(pedacos, mov, -1);
    passoMesa(pedacos, mov, NaN);
    expect(tudoFinito(pedacos, mov)).toBe(true);
    const fontes = montarFontes(pedacos);
    for (const b of campoNaGrade(fontes)) expect(finito(b.bx, b.by)).toBe(true);
  });
});

describe('Robustez: ímãs sobrepostos', () => {
  it('dois ímãs no mesmo lugar não geram forças infinitas', () => {
    for (const tipo of ['barra', 'disco', 'ferradura']) {
      const a = criarIma(tipo, 0, 0, 0, 1);
      const b = criarIma(tipo, 0, 0, 0, 1);
      const c = criarIma(tipo, 0.0001, 0, Math.PI, 1);
      const forcas = calcularForcas([a, b, c]);
      for (const f of forcas.porIma.values()) {
        expect(finito(f.fx, f.fy, f.tau)).toBe(true);
        expect(Math.hypot(f.fx, f.fy)).toBeLessThan(1000);
      }
    }
  });

  it('ímãs sobrepostos se separam sem explodir: a velocidade fica limitada', () => {
    const imas = [criarIma('barra', 0, 0, 0, 1), criarIma('barra', 0.002, 0.001, Math.PI, 1), criarIma('disco', 0, 0, 1, 1)];
    const mov = new Map();
    const limites = { x0: -0.15, y0: -0.1, x1: 0.15, y1: 0.1 };
    for (let i = 0; i < 300; i++) {
      passoMesa(imas, mov, 1 / 60, { limites });
      for (const v of mov.values()) {
        expect(Math.hypot(v.vx, v.vy)).toBeLessThanOrEqual(MESA.velocidadeMaxima + 1e-9);
        expect(Math.abs(v.w)).toBeLessThanOrEqual(MESA.giroMaximo + 1e-9);
      }
    }
    expect(tudoFinito(imas, mov)).toBe(true);
  });
});

describe('Robustez: bordas da tela', () => {
  it('um ímã empurrado para a borda para na borda, inteiro dentro da área', () => {
    const limites = { x0: -0.1, y0: -0.06, x1: 0.1, y1: 0.06 };
    const ima = criarIma('barra', 0.09, 0.05, 0.4, 1);
    const mov = new Map([[ima.id, { vx: 0.5, vy: 0.5, w: 0 }]]);
    for (let i = 0; i < 120; i++) {
      mov.get(ima.id).vx = 0.5; // empurrado contra o canto
      mov.get(ima.id).vy = 0.5;
      passoMesa([ima], mov, 1 / 60, { limites });
    }
    const r = corpoDoIma(ima).raioBola;
    for (const b of bolasNoMundo(ima)) {
      expect(b.x - r).toBeGreaterThanOrEqual(limites.x0 - 1e-9);
      expect(b.x + r).toBeLessThanOrEqual(limites.x1 + 1e-9);
      expect(b.y - r).toBeGreaterThanOrEqual(limites.y0 - 1e-9);
      expect(b.y + r).toBeLessThanOrEqual(limites.y1 + 1e-9);
    }
  });
});

describe('Robustez: NaN e infinito não se espalham', () => {
  it('um ímã com posição NaN volta à última posição válida, com aviso no console', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const a = criarIma('barra', -0.05, 0, 0, 1);
    const b = criarIma('disco', 0.05, 0, 0, 1);
    const mov = new Map();
    passoMesa([a, b], mov, 1 / 60);
    const antes = { x: a.x, y: a.y, angulo: a.angulo };
    a.x = NaN;
    a.angulo = Infinity;
    passoMesa([a, b], mov, 1 / 60);
    expect(tudoFinito([a, b], mov)).toBe(true);
    expect(Math.abs(a.x - antes.x)).toBeLessThan(0.01);
    expect(Math.abs(a.angulo - antes.angulo)).toBeLessThan(0.1);
    expect(aviso).toHaveBeenCalled();
  });

  it('o campo em todos os pontos da grade é sempre finito, mesmo com um objeto inválido', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bons = [criarIma('barra', -0.04, 0, 0, 1), criarIma('ferradura', 0.05, 0.03, 1, 1)];
    const ruins = [
      criarIma('barra', NaN, 0, 0, 1),
      criarIma('disco', 0, Infinity, 0, 1),
      { ...criarIma('barra', 0, 0, 0, 1), momento: NaN },
      criarIma('barra', 0, 0, NaN, 1),
    ];
    const fontes = montarFontes([...bons, ...ruins]);
    const valores = campoNaGrade(fontes, 0.005);
    expect(valores.length).toBeGreaterThan(1000);
    for (const b of valores) expect(finito(b.bx, b.by)).toBe(true);
    // e os ímãs válidos continuam lá
    expect(fontes.dipolos.length + fontes.polos.length).toBeGreaterThan(0);
  });

  it('o campo continua finito em toda a grade depois de muitos passos com pedaços quebrados', () => {
    const { pedacos } = quebrarComoNaTela(criarIma('barra', 0, 0, 0, 1), 'ao-longo');
    const outros = quebrarComoNaTela(criarIma('barra', 0.04, 0.01, 2, 1), 'atravessando').pedacos;
    const imas = [...pedacos, ...outros];
    const mov = new Map();
    for (let i = 0; i < 400; i++) passoMesa(imas, mov, i % 9 === 0 ? 0 : 1 / 60);
    for (const b of campoNaGrade(montarFontes(imas))) expect(finito(b.bx, b.by)).toBe(true);
  });
});
