import { describe, it, expect } from 'vitest';
import { campoDipolo, campoTerra, campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { BARRA, contemPonto, criarIma, montarFontes } from '../src/modulos/campo-magnetico/imas.js';
import {
  calcularLinhas,
  distribuirSementes,
  linhasPorIma,
  tracarLinha,
} from '../src/modulos/campo-magnetico/linhas.js';
import {
  criarFonte,
  dentroDaFonte,
  montarFontes as montar,
} from '../src/modulos/campo-magnetico/fontes.js';

const limites = { x0: -1, x1: 1, y0: -1, y1: 1 };

describe('Traçado numérico das linhas de campo', () => {
  it('segue a curva exata do dipolo, r = C·sen²θ', () => {
    const ima = { x: 0, y: 0, angulo: 0, momento: 1 };
    const campo = (x, y) => campoDipolo(ima, x, y);
    // ponto inicial com θ = 30° e r = 3 cm  →  C = r / sen²θ = 0,12 m
    const t0 = Math.PI / 6;
    const r0 = 0.03;
    const C = r0 / Math.sin(t0) ** 2;
    const { pontos } = tracarLinha(campo, r0 * Math.cos(t0), r0 * Math.sin(t0), 1, {
      passo: 0.0005,
      maxPassos: 600,
      limites,
      parar: (x, y) => Math.hypot(x, y) < 0.02,
    });
    expect(pontos.length).toBeGreaterThan(100);
    for (const p of pontos) {
      const r = Math.hypot(p.x, p.y);
      const sen = Math.abs(p.y) / r;
      expect(Math.abs(r / sen ** 2 - C) / C).toBeLessThan(0.01);
    }
  });

  it('para ao entrar num ímã e informa o motivo', () => {
    const ima = criarIma('barra');
    const fontes = montarFontes([ima]);
    const campo = (x, y) => campoTotal(fontes, x, y);
    const r = tracarLinha(campo, 0.03, 0.015, 1, {
      passo: 0.001,
      maxPassos: 5000,
      limites,
      parar: (x, y) => contemPonto(ima, x, y),
    });
    expect(r.fim).toBe('ima');
    // terminou do lado do polo Sul (x < 0)
    expect(r.pontos.at(-1).x).toBeLessThan(0);
  });

  it('para ao sair da área visível', () => {
    const campo = () => ({ bx: 1, by: 0 });
    const r = tracarLinha(campo, 0, 0, 1, { passo: 0.1, maxPassos: 100, limites });
    expect(r.fim).toBe('fora');
    const ultimo = r.pontos.at(-1).x;
    expect(ultimo).toBeGreaterThan(1);
    expect(ultimo).toBeLessThan(1.1 + 1e-9);
  });

  it('para onde o campo é zero', () => {
    const r = tracarLinha(() => ({ bx: 0, by: 0 }), 0, 0, 1, {
      passo: 0.1,
      maxPassos: 100,
      limites,
    });
    expect(r.fim).toBe('nulo');
  });
});

describe('Conjunto de linhas', () => {
  const vista = { x0: -0.2, x1: 0.2, y0: -0.15, y1: 0.15 };

  it('linhas de um ímã em barra saem do Norte e terminam no Sul', () => {
    const ima = criarIma('barra');
    const linhas = calcularLinhas([ima], montarFontes([ima]), vista, 2000);
    expect(linhas.length).toBeGreaterThanOrEqual(linhasPorIma(ima.momento));
    let doNorteAoSul = 0;
    const face = BARRA.comprimento / 2;
    for (const l of linhas) {
      const ini = l[0];
      const fim = l.at(-1);
      // nenhuma linha começa no polo Sul nem termina no polo Norte: com o
      // ímã de tamanho finito, saem da face Norte e entram pela face Sul
      if (contemPonto(ima, ini.x, ini.y)) expect(ini.x).toBeGreaterThan(face - 0.003);
      if (contemPonto(ima, fim.x, fim.y)) expect(fim.x).toBeLessThan(-face + 0.003);
      if (contemPonto(ima, ini.x, ini.y) && contemPonto(ima, fim.x, fim.y)) doNorteAoSul++;
    }
    // algumas linhas ficam inteiras na tela, indo do Norte ao Sul (as que
    // saem do meio da face vão longe, ao longo do eixo)
    expect(doNorteAoSul).toBeGreaterThanOrEqual(4);
  });

  it('ferradura: há linhas que atravessam a abertura, do Norte ao Sul', () => {
    const ima = criarIma('ferradura');
    const linhas = calcularLinhas([ima], montarFontes([ima]), vista, 2000);
    const curtas = linhas.filter((l) => {
      const fim = l.at(-1);
      // começa na ponta Norte (y < 0) e termina na ponta Sul (y > 0)
      return l[0].y < 0 && fim.y > 0 && l[0].x > 0.03 && contemPonto(ima, fim.x, fim.y) && l.length < 60;
    });
    expect(curtas.length).toBeGreaterThan(0);
  });

  it('dois ímãs: as linhas evitam passar por dentro dos ímãs', () => {
    const imas = [criarIma('barra', -0.06, 0, 0), criarIma('disco', 0.07, 0.03, 1)];
    const linhas = calcularLinhas(imas, montarFontes(imas), vista, 2000);
    for (const l of linhas) {
      // só o primeiro e o último ponto podem estar dentro de um ímã
      for (const p of l.slice(1, -1)) {
        expect(imas.some((i) => contemPonto(i, p.x, p.y))).toBe(false);
      }
    }
  });

  it('ímã mais forte tem mais linhas', () => {
    expect(linhasPorIma(2)).toBeGreaterThan(linhasPorIma(0.5));
  });

  it('com o campo da Terra, aparecem linhas vindas da borda da tela', () => {
    const fontes = montarFontes([], campoTerra(25));
    const linhas = calcularLinhas([], fontes, vista, 2000);
    // 30 cm de altura de tela, uma linha a cada 80 px (4 cm) → 10 linhas
    expect(linhas.length).toBe(10);
    for (const l of linhas) {
      expect(l[0].y).toBeCloseTo(vista.y1); // entram por baixo...
      expect(l.at(-1).y).toBeLessThan(vista.y0); // ...e saem por cima (norte)
    }
  });
});

describe('Distribuição dos pontos de partida', () => {
  it('pesos iguais dão pontos igualmente espaçados', () => {
    const pontos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    expect(distribuirSementes(pontos, pontos.map(() => 1), 5)).toEqual([0, 2, 4, 6, 8]);
  });

  it('peso zero não gera pontos', () => {
    expect(distribuirSementes([1, 2], [0, 0], 3)).toEqual([]);
  });
});

describe('Linhas de campo das correntes', () => {
  const vista = { x0: -0.2, x1: 0.2, y0: -0.15, y1: 0.15 };
  const escala = 2000;

  it('em volta de um fio, as linhas são círculos fechados centrados no fio', () => {
    const fio = criarFonte('fio', 0.01, -0.02);
    const linhas = calcularLinhas([fio], montar([fio]), vista, escala);
    expect(linhas.length).toBeGreaterThanOrEqual(5);
    const raios = [];
    for (const l of linhas) {
      const r0 = Math.hypot(l[0].x - fio.x, l[0].y - fio.y);
      raios.push(r0);
      // a linha não sai da tela: dá a volta e fecha
      const ultimo = l[l.length - 1];
      if (r0 < 0.1) expect(Math.hypot(ultimo.x - l[0].x, ultimo.y - l[0].y)).toBeLessThan(0.003);
      for (const p of l) {
        if (r0 < 0.1) expect(Math.abs(Math.hypot(p.x - fio.x, p.y - fio.y) - r0) / r0).toBeLessThan(0.01);
      }
    }
    // mais juntas perto do fio, onde o campo é mais forte
    raios.sort((a, b) => a - b);
    expect(raios[1] - raios[0]).toBeLessThan(raios[raios.length - 1] - raios[raios.length - 2]);
  });

  it('corrente saindo da tela: as linhas giram no sentido anti-horário', () => {
    const fio = criarFonte('fio');
    const [l] = calcularLinhas([fio], montar([fio]), vista, escala);
    // produto vetorial r × dl: negativo = anti-horário na tela (y para baixo)
    const p = l[0];
    const q = l[1];
    expect(p.x * (q.y - p.y) - p.y * (q.x - p.x)).toBeLessThan(0);
  });

  it('as linhas atravessam o miolo do solenoide no sentido do eixo', () => {
    const sol = criarFonte('solenoide', 0, 0, 0);
    const linhas = calcularLinhas([sol], montar([sol]), vista, escala);
    expect(linhas.length).toBeGreaterThanOrEqual(4);
    for (const l of linhas) {
      // cada linha passa por dentro, indo da esquerda (S) para a direita (N)
      const dentro = l.filter((p) => Math.abs(p.x) < 0.03 && Math.abs(p.y) < 0.012);
      expect(dentro.length).toBeGreaterThan(5);
      expect(dentro[dentro.length - 1].x).toBeGreaterThan(dentro[0].x);
    }
  });

  it('as linhas da espira passam por dentro dela e não entram no fio', () => {
    const esp = criarFonte('espira', 0, 0, 0);
    const linhas = calcularLinhas([esp], montar([esp]), vista, escala);
    expect(linhas.length).toBeGreaterThanOrEqual(4);
    for (const l of linhas) {
      expect(l.some((p) => Math.abs(p.x) < 0.002 && Math.abs(p.y) < 0.025)).toBe(true);
      // só o último ponto pode estar no fio (onde a linha parou)
      expect(l.slice(1, -1).some((p) => dentroDaFonte(esp, p.x, p.y))).toBe(false);
    }
  });
});
