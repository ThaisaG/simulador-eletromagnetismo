import { describe, it, expect } from 'vitest';
import { TEXTO_GAUSSIMETRO } from '../src/modulos/campo-magnetico/info-gaussimetro.js';
import { MU0, campoTerra } from '../src/modulos/campo-magnetico/fisica.js';
import { criarFonte } from '../src/modulos/campo-magnetico/fontes.js';
import { BARRA } from '../src/modulos/campo-magnetico/imas.js';
import { campoNoEixoDoPrisma } from './util-prisma.js';
import { SOLENOIDE } from '../src/modulos/campo-magnetico/correntes.js';
import {
  CABECALHO_TEMPO,
  UNIDADES,
  converterCampo,
  csvDistancia,
  csvTempo,
  formatarCampo,
  inclinacaoLogLog,
  leituraDaSonda,
  lerCsv,
  medirAoLongoDaLinha,
} from '../src/modulos/campo-magnetico/medidas.js';
import { marcasEixo, marcasLog } from '../src/modulos/campo-magnetico/grafico.js';

/** Pontos válidos (fora dos ímãs) de uma medida. */
const validos = (pontos) => pontos.filter((p) => p.b !== null);

describe('Gráfico B × distância comparado com 1/r³', () => {
  it('no eixo de um ímã em barra: perto, a fórmula do ímã prismático; longe, a do dipolo', () => {
    const ima = criarFonte('barra', 0, 0, 0); // m = 1 A·m², eixo para a direita
    // linha medida a partir do centro do ímã, ao longo do eixo, até 1,5 m
    const pontos = medirAoLongoDaLinha([ima], { x: 0, y: 0 }, { x: 1.5, y: 0 }, { n: 1501 });
    const fora = validos(pontos);
    expect(fora.length).toBeGreaterThan(1400);
    for (const p of fora) {
      const r = p.d / 100; // cm → m
      const dipolo = ((MU0 * ima.momento) / (2 * Math.PI * r ** 3)) * 1e6; // µT
      // a curva teórica (dipolo ideal) é a fórmula 1/r³ em todos os pontos
      expect(Math.abs(p.bTeorico - dipolo) / dipolo).toBeLessThan(1e-9);
      // o simulado é o ímã de tamanho finito
      const z = r - BARRA.comprimento / 2;
      const prisma = campoNoEixoDoPrisma(ima.momento, z) * 1e6;
      expect(Math.abs(p.b - prisma) / prisma).toBeLessThan(5e-5);
      // ... que se aproxima do dipolo longe do ímã
      if (r >= 1) expect(Math.abs(p.b - dipolo) / dipolo).toBeLessThan(0.004);
    }
    // perto do polo, a curva do dipolo fica bem abaixo da medida simulada
    const aUmCm = fora.find((p) => Math.abs(p.d - 5) < 1e-6);
    expect(aUmCm.b / aUmCm.bTeorico).toBeGreaterThan(2.5);
  });

  it('B·r³ é constante: dobrar a distância divide o campo por 8', () => {
    const ima = criarFonte('disco', 0.01, -0.02, Math.PI / 6);
    const fim = { x: 0.01 + 0.14 * Math.cos(Math.PI / 6), y: -0.02 + 0.14 * Math.sin(Math.PI / 6) };
    const pontos = validos(medirAoLongoDaLinha([ima], { x: ima.x, y: ima.y }, fim, { n: 141 }));
    const em = (cm) => pontos.find((p) => Math.abs(p.d - cm) < 1e-6).b;
    expect(em(5) / em(10)).toBeCloseTo(8, 6);
    expect(em(6) / em(12)).toBeCloseTo(8, 6);
    const produto = pontos.map((p) => p.b * p.d ** 3);
    for (const v of produto) expect(v / produto[0]).toBeCloseTo(1, 8);
  });

  it('ímã em barra: B·r³ só fica constante longe; perto do polo, cresce mais rápido', () => {
    const ima = criarFonte('barra', 0.01, -0.02, Math.PI / 6);
    const c = Math.cos(Math.PI / 6);
    const s = Math.sin(Math.PI / 6);
    const fim = { x: 0.01 + 1.4 * c, y: -0.02 + 1.4 * s };
    const pontos = validos(medirAoLongoDaLinha([ima], { x: ima.x, y: ima.y }, fim, { n: 141 }));
    const em = (cm) => pontos.find((p) => Math.abs(p.d - cm) < 1e-6).b;
    expect(Math.abs(em(60) / em(120) / 8 - 1)).toBeLessThan(0.01);
    expect(em(10) / em(20)).toBeGreaterThan(9);
  });

  it('no gráfico log × log, a inclinação é −3 (B ∝ 1/r³)', () => {
    const ima = criarFonte('disco', 0, 0, 0);
    const pontos = validos(medirAoLongoDaLinha([ima], { x: 0, y: 0 }, { x: 0, y: -0.14 }));
    // na direção perpendicular ao eixo (equador) também: B = μ0·m/(4π·r³)
    for (const p of pontos) {
      const r = p.d / 100;
      const esperado = ((MU0 * ima.momento) / (4 * Math.PI * r ** 3)) * 1e6;
      expect(Math.abs(p.b - esperado) / esperado).toBeLessThan(1e-9);
    }
    const p = inclinacaoLogLog(pontos.map((q) => q.d), pontos.map((q) => q.b));
    expect(p).toBeCloseTo(-3, 9);
  });

  it('em qualquer direção, longe do centro, o campo cai com 1/r³', () => {
    const ima = criarFonte('barra', 0, 0, 0);
    const ang = 1.1;
    const pontos = validos(
      medirAoLongoDaLinha([ima], { x: 0, y: 0 }, { x: 2 * Math.cos(ang), y: 2 * Math.sin(ang) }),
    ).filter((q) => q.d >= 50);
    expect(inclinacaoLogLog(pontos.map((q) => q.d), pontos.map((q) => q.b))).toBeCloseTo(-3, 1);
  });

  it('os pontos dentro do ímã ficam de fora do gráfico', () => {
    const ima = criarFonte('barra', 0, 0, 0);
    const pontos = medirAoLongoDaLinha([ima], { x: 0, y: 0 }, { x: 0.1, y: 0 }, { n: 101 });
    for (const p of pontos) {
      if (p.d <= (BARRA.comprimento / 2) * 100 - 1e-9) expect(p.b).toBeNull();
      else expect(p.b).not.toBeNull();
    }
  });

  it('solenoide: perto dele a lei 1/r³ não vale; longe, a inclinação tende a −3', () => {
    const s = criarFonte('solenoide', 0, 0, 0);
    const L = SOLENOIDE.comprimento;
    // ao longo do eixo, de uma ponta do solenoide até longe
    const perto = validos(medirAoLongoDaLinha([s], { x: L / 2 + 0.006, y: 0 }, { x: 0.12, y: 0 }));
    const longe = validos(medirAoLongoDaLinha([s], { x: 0.4, y: 0 }, { x: 1.2, y: 0 }));
    // distâncias medidas a partir do centro do solenoide
    const r = (pontos, x0) => pontos.map((p) => x0 * 100 + p.d);
    const pPerto = inclinacaoLogLog(r(perto, L / 2 + 0.006), perto.map((p) => p.b));
    const pLonge = inclinacaoLogLog(r(longe, 0.4), longe.map((p) => p.b));
    expect(pLonge).toBeCloseTo(-3, 1);
    expect(Math.abs(pPerto + 3)).toBeGreaterThan(0.3);
    // a curva teórica (dipolo ideal, m = N·I·πR²) encosta na simulada só de longe
    const errLonge = Math.abs(longe.at(-1).b - longe.at(-1).bTeorico) / longe.at(-1).b;
    const errPerto = Math.abs(perto[0].b - perto[0].bTeorico) / perto[0].b;
    expect(errLonge).toBeLessThan(0.01);
    expect(errPerto).toBeGreaterThan(0.2);
  });

  it('fio: o campo cai com 1/r (inclinação −1), igual à teoria', () => {
    const fio = criarFonte('fio', 0, 0);
    const pontos = validos(medirAoLongoDaLinha([fio], { x: 0, y: 0 }, { x: 0.15, y: 0 }));
    expect(inclinacaoLogLog(pontos.map((q) => q.d), pontos.map((q) => q.b))).toBeCloseTo(-1, 9);
    for (const p of pontos) expect(p.bTeorico).toBeCloseTo(p.b, 9);
  });

  it('com o campo da Terra incluído, longe do ímã o campo tende ao da Terra', () => {
    const ima = criarFonte('barra', 0, 0, 0);
    const terra = campoTerra(25);
    const pontos = validos(medirAoLongoDaLinha([ima], { x: 0, y: 0 }, { x: 3, y: 0 }, { terra, n: 300 }));
    expect(pontos.at(-1).b).toBeCloseTo(25, 1);
    expect(pontos.at(-1).bTeorico).toBeCloseTo(25, 1);
  });
});

describe('Inclinação log × log', () => {
  it('encontra o expoente de uma lei de potência', () => {
    const xs = [1, 2, 3, 5, 8, 13];
    expect(inclinacaoLogLog(xs, xs.map((x) => 7 * x ** -3))).toBeCloseTo(-3, 12);
    expect(inclinacaoLogLog(xs, xs.map((x) => 0.5 * x ** 2))).toBeCloseTo(2, 12);
  });

  it('ignora pontos sem valor e devolve NaN sem dados suficientes', () => {
    expect(inclinacaoLogLog([0, 1, 2, null], [5, 1, 0.125, 3])).toBeCloseTo(-3, 12);
    expect(inclinacaoLogLog([1], [1])).toBeNaN();
  });
});

describe('Leitura do gaussímetro (eixos da sonda)', () => {
  const campo = { bx: 30e-6, by: -40e-6 }; // na tela: para a direita e para cima

  it('sonda com a ponta para cima: x para a direita, y ao longo da haste (para a ponta)', () => {
    const l = leituraDaSonda(campo, 0);
    expect(l.bx).toBeCloseTo(30, 9);
    expect(l.by).toBeCloseTo(40, 9);
    expect(l.b).toBeCloseTo(50, 9);
  });

  it('girar a sonda muda Bx e By, mas não |B|', () => {
    // sonda deitada, com a ponta virada para a direita da tela
    const l = leituraDaSonda(campo, Math.PI / 2);
    expect(l.bx).toBeCloseTo(-40, 9); // o x da sonda aponta para baixo na tela
    expect(l.by).toBeCloseTo(30, 9);
    for (const a of [0.3, 1, 2.5, -1.2]) expect(leituraDaSonda(campo, a).b).toBeCloseTo(50, 9);
  });
});

describe('Unidades do gaussímetro (µT, mT e G)', () => {
  it('1 G = 100 µT, 1 mT = 1000 µT e 1 T = 10 000 G', () => {
    expect(converterCampo(100, 'G')).toBeCloseTo(1, 12);
    expect(converterCampo(1000, 'mT')).toBeCloseTo(1, 12);
    expect(converterCampo(1e6, 'G')).toBeCloseTo(10000, 9); // 1 T
    expect(converterCampo(1e6, 'mT')).toBeCloseTo(1000, 9); // 1 T
    expect(converterCampo(42, 'uT')).toBe(42);
    expect(Object.values(UNIDADES).map((u) => u.simbolo)).toEqual(['µT', 'mT', 'G']);
  });

  it('escreve o valor com 3 algarismos significativos e vírgula decimal', () => {
    expect(formatarCampo(345, 'uT')).toBe('345 µT');
    expect(formatarCampo(345, 'mT')).toBe('0,345 mT');
    expect(formatarCampo(345, 'G')).toBe('3,45 G');
    expect(formatarCampo(25, 'G')).toBe('0,250 G'); // campo da Terra
    expect(formatarCampo(24.68, 'uT')).toBe('24,7 µT');
    expect(formatarCampo(5000, 'G')).toBe('50,0 G'); // ímã de geladeira
    expect(formatarCampo(0, 'mT')).toBe('0 mT');
    // a menor divisão é 0,01 µT: o que for menor aparece como zero
    expect(formatarCampo(-1e-9, 'uT')).toBe('0 µT');
    expect(formatarCampo(3e-4, 'G')).toBe('0 G');
    expect(formatarCampo(0.0345, 'uT')).toBe('0,03 µT');
    expect(formatarCampo(-12.3, 'uT')).toBe('-12,3 µT');
  });
});

describe('Arquivos CSV', () => {
  it('exporta B × tempo com as mesmas colunas do phyphox, em formato brasileiro', () => {
    const csv = csvTempo([
      { t: 0, bx: 1.5, by: -2, b: 2.5 },
      { t: 0.1, bx: 3, by: 4, b: 5 },
    ]);
    const linhas = csv.trim().split('\r\n');
    expect(linhas[0]).toBe(CABECALHO_TEMPO.map((c) => `"${c}"`).join(';'));
    expect(linhas[1]).toBe('0;1,5;-2;0;2,5');
    expect(linhas[2]).toBe('0,1;3;4;0;5');
  });

  it('o que é exportado volta igual ao ser importado', () => {
    const amostras = [0, 0.1, 0.2].map((t, i) => ({ t, bx: i * 1.25, by: -i, b: Math.hypot(i * 1.25, i) }));
    const lido = lerCsv(csvTempo(amostras));
    expect(lido.tipo).toBe('tempo');
    expect(lido.x).toEqual([0, 0.1, 0.2]);
    expect(lido.bx).toEqual([0, 1.25, 2.5]);
    expect(lido.b[2]).toBeCloseTo(Math.hypot(2.5, 2), 5);

    const pontos = [
      { d: 0, b: null, bTeorico: null },
      { d: 4.5, b: 120.25, bTeorico: 119 },
    ];
    const dist = lerCsv(csvDistancia(pontos));
    expect(dist.tipo).toBe('distancia');
    expect(dist.x).toEqual([4.5]); // a linha sem medida (dentro do ímã) é pulada
    expect(dist.b).toEqual([120.25]);
  });

  it('lê o CSV do phyphox (vírgula e ponto decimal, cabeçalho em inglês)', () => {
    const texto = [
      '"Time (s)","Magnetic field x (µT)","Magnetic field y (µT)","Magnetic field z (µT)","Absolute field (µT)"',
      '0.000000000E0,-1.2E1,3.0E1,-4.0E1,5.12E1',
      '1.000000000E-2,-1.3E1,3.1E1,-4.0E1,5.2E1',
      '',
    ].join('\n');
    const d = lerCsv(texto);
    expect(d.tipo).toBe('tempo');
    expect(d.x).toEqual([0, 0.01]);
    expect(d.bx).toEqual([-12, -13]);
    expect(d.by).toEqual([30, 31]);
    expect(d.bz).toEqual([-40, -40]);
    expect(d.b).toEqual([51.2, 52]);
  });

  it('lê o CSV do phyphox em português (ponto e vírgula e vírgula decimal)', () => {
    const texto =
      '﻿"Tempo (s)";"Campo magnético x (µT)";"Campo magnético y (µT)";"Campo magnético z (µT)";"Campo absoluto (µT)"\r\n' +
      '0,0;10,5;-20;0;22,58\r\n0,02;11;-21;0;23,7\r\n';
    const d = lerCsv(texto);
    expect(d.x).toEqual([0, 0.02]);
    expect(d.bx).toEqual([10.5, 11]);
    expect(d.b).toEqual([22.58, 23.7]);
  });

  it('lê CSV separado por tabulação e calcula |B| quando a coluna falta', () => {
    const texto = 'Time (s)\tBx\tBy\tBz\n0\t3\t4\t12\n0.5\t0\t0\t1\n';
    const d = lerCsv(texto);
    expect(d.b).toEqual([13, 1]);
    expect(d.x).toEqual([0, 0.5]);
  });

  it('lê CSV sem cabeçalho na ordem do phyphox (t, x, y, z, |B|)', () => {
    const d = lerCsv('0,1,2,2,3\n1,0,0,5,5\n');
    expect(d.x).toEqual([0, 1]);
    expect(d.b).toEqual([3, 5]);
  });

  it('exporta na unidade escolhida e, ao importar, converte de volta para µT', () => {
    const amostras = [{ t: 0.1, bx: 300, by: -400, b: 500 }];
    const csvG = csvTempo(amostras, 'G');
    expect(csvG.split('\r\n')[0]).toContain('"Campo absoluto (G)"');
    expect(csvG.split('\r\n')[1]).toBe('0,1;3;-4;0;5');
    const lido = lerCsv(csvG);
    expect(lido.b[0]).toBeCloseTo(500, 9);
    expect(lido.bx[0]).toBeCloseTo(300, 9);
    const pontos = [{ d: 2, b: 1500, bTeorico: null }];
    const csvMt = csvDistancia(pontos, 'mT');
    expect(csvMt).toContain('"Campo absoluto simulado (mT)"');
    expect(csvMt.split('\r\n')[1]).toBe('2;1,5;');
    expect(lerCsv(csvMt).b[0]).toBeCloseTo(1500, 9);
  });

  it('lê colunas em gauss, mT ou tesla de outros aparelhos', () => {
    expect(lerCsv('t (s),B (gauss)\n0,2.5\n').b[0]).toBeCloseTo(250, 9);
    expect(lerCsv('t (s);B [mT]\n0;0,05\n').b[0]).toBeCloseTo(50, 9);
    expect(lerCsv('t (s),B (T)\n0,0.00003\n').b[0]).toBeCloseTo(30, 9);
  });

  it('avisa quando o arquivo não tem medidas de campo', () => {
    expect(() => lerCsv('')).toThrow();
    expect(() => lerCsv('"Tempo (s)";"Aceleração (m/s²)"\n0;1\n')).toThrow();
    expect(() => lerCsv('"Tempo (s)";"Campo absoluto (µT)"\nabc;def\n')).toThrow();
  });
});

describe('Marcas dos eixos do gráfico', () => {
  it('usa números redondos (1, 2 ou 5 × potência de 10)', () => {
    expect(marcasEixo(0, 100, 5)).toEqual({ passo: 20, marcas: [0, 20, 40, 60, 80, 100] });
    expect(marcasEixo(0, 7.3, 4).passo).toBe(2);
    const { passo, marcas } = marcasEixo(-0.03, 0.12, 5);
    expect(passo).toBeCloseTo(0.05);
    expect(marcas.map((v) => +v.toFixed(10))).toEqual([0, 0.05, 0.1]);
  });

  it('no eixo log, marca as potências de 10', () => {
    expect(marcasLog(0.5, 2000)).toEqual([1, 10, 100, 1000]);
    expect(marcasLog(3, 60)).toEqual([5, 10, 20, 50]);
  });
});

describe('"Mais informações": eixos do visor', () => {
  it('explica que o sensor mede na própria orientação e que |B| não muda', () => {
    expect(TEXTO_GAUSSIMETRO).toContain('Um sensor real mede o campo em relação à sua própria orientação');
    expect(TEXTO_GAUSSIMETRO).toContain('girar a sonda muda Bx e By, mas não muda |B|');
    expect(TEXTO_GAUSSIMETRO).toContain('Eixos da tela');
    expect(TEXTO_GAUSSIMETRO).toContain('Eixos da sonda');
  });
});
