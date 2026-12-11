import { describe, it, expect } from 'vitest';
import {
  LARGURA_COMPUTADOR,
  aparelhoCelular,
  janelaDeCelular,
  lerPreferencia,
  modoDeExibicao,
  salvarPreferencia,
  versaoAtual,
  outraVersao,
  preferenciaPara,
} from '../src/versao.js';
import { criarRitmo, diferencaDeAngulo, geometriaDosDedos, limitarCentro, zoomDaPinca } from '../src/tela.js';
import { partesDoMostrador, tamanhoDoMostrador, MOSTRADOR_PX } from '../src/modulos/campo-magnetico/desenho.js';
import { calcularLinhas } from '../src/modulos/campo-magnetico/linhas.js';
import { criarIma, montarFontes } from '../src/modulos/campo-magnetico/imas.js';

/** Armazenamento de mentira (como o localStorage). */
function memoria() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

describe('Versão para celular ou computador', () => {
  it('por padrão é automática, e a escolha fica salva', () => {
    const a = memoria();
    expect(lerPreferencia(a)).toBe('auto');
    salvarPreferencia('celular', a);
    expect(lerPreferencia(a)).toBe('celular');
    salvarPreferencia('computador', a);
    expect(lerPreferencia(a)).toBe('computador');
    salvarPreferencia('auto', a); // voltar à versão do aparelho desfaz a escolha
    expect(lerPreferencia(a)).toBe('auto');
    expect(a.getItem('simulador-versao')).toBeNull();
  });

  it('valores estranhos ou armazenamento bloqueado: automático', () => {
    const a = memoria();
    a.setItem('simulador-versao', 'tablet');
    expect(lerPreferencia(a)).toBe('auto');
    const bloqueado = {
      getItem() {
        throw new Error('bloqueado');
      },
      setItem() {
        throw new Error('bloqueado');
      },
    };
    expect(lerPreferencia(bloqueado)).toBe('auto');
    expect(() => salvarPreferencia('celular', bloqueado)).not.toThrow();
  });

  it('no automático, a versão segue o tamanho da janela (em pé e deitado)', () => {
    for (const [w, h] of [[360, 740], [390, 844], [412, 915], [430, 932], [740, 360], [915, 412]]) {
      expect(janelaDeCelular(w, h)).toBe(true);
      expect(versaoAtual('auto', w, h)).toBe('celular');
    }
    for (const [w, h] of [[1280, 800], [1024, 768], [800, 700]]) {
      expect(janelaDeCelular(w, h)).toBe(false);
      expect(versaoAtual('auto', w, h)).toBe('computador');
    }
    // a escolha manual vale em qualquer tela
    expect(versaoAtual('celular', 1280, 800)).toBe('celular');
    expect(versaoAtual('computador', 360, 740)).toBe('computador');
  });

  it('o botão leva à outra versão; voltar à versão do aparelho desfaz a escolha', () => {
    expect(outraVersao('celular')).toBe('computador');
    expect(outraVersao('computador')).toBe('celular');
    // num celular: "Versão para computador" fica salva; "Versão para celular" volta ao automático
    expect(preferenciaPara('computador', 390, 844)).toBe('computador');
    expect(preferenciaPara('celular', 390, 844)).toBe('auto');
    // num computador: o contrário
    expect(preferenciaPara('celular', 1920, 1080)).toBe('celular');
    expect(preferenciaPara('computador', 1920, 1080)).toBe('auto');
  });

  it('como a página é montada', () => {
    expect(aparelhoCelular(390, 844)).toBe(true);
    expect(aparelhoCelular(844, 390)).toBe(true);
    expect(aparelhoCelular(1920, 1080)).toBe(false);
    // computador + versão para celular: moldura de celular
    expect(modoDeExibicao('celular', 1920, 1080)).toBe('moldura');
    // celular + versão para celular: nada muda
    expect(modoDeExibicao('celular', 390, 844)).toBe('normal');
    // celular + versão para computador: página larga
    expect(modoDeExibicao('computador', 390, 844)).toBe('largo');
    expect(LARGURA_COMPUTADOR).toBe(1024);
    // computador + versão para computador, ou automático: nada muda
    expect(modoDeExibicao('computador', 1920, 1080)).toBe('normal');
    expect(modoDeExibicao('auto', 390, 844)).toBe('normal');
    expect(modoDeExibicao('auto', 1920, 1080)).toBe('normal');
    // dentro da moldura, a página é a normal (sem moldura dentro da moldura)
    expect(modoDeExibicao('celular', 1920, 1080, true)).toBe('normal');
  });
});

describe('Gestos de dois dedos', () => {
  it('distância, ângulo e ponto do meio', () => {
    const g = geometriaDosDedos({ x: 0, y: 0 }, { x: 30, y: 40 });
    expect(g.distancia).toBe(50);
    expect(g.meio).toEqual({ x: 15, y: 20 });
    expect(g.angulo).toBeCloseTo(Math.atan2(40, 30));
  });

  it('girar os dedos gira o ímã do mesmo tanto, sem pular ao passar de 180°', () => {
    expect(diferencaDeAngulo(0.5, 0.2)).toBeCloseTo(0.3);
    expect(diferencaDeAngulo(-3.1, 3.1)).toBeCloseTo(2 * Math.PI - 6.2);
    expect(diferencaDeAngulo(3.1, -3.1)).toBeCloseTo(-(2 * Math.PI - 6.2));
  });

  const base = { escalaBase: 1000, largura: 400, altura: 600 };

  it('pinça: afastar os dedos aproxima; o ponto sob os dedos fica sob os dedos', () => {
    const meio = { x: 100, y: 150 };
    const pontoMundo = { x: (meio.x - 200) / 1000, y: (meio.y - 300) / 1000 }; // sem zoom, centro (0, 0)
    const r = zoomDaPinca({ zoomInicial: 1, distanciaInicial: 100, distancia: 200, pontoMundo, meio, ...base });
    expect(r.zoom).toBe(2);
    // o ponto do mundo continua sob os dedos
    const px = 200 + (pontoMundo.x - r.centro.x) * 1000 * r.zoom;
    const py = 300 + (pontoMundo.y - r.centro.y) * 1000 * r.zoom;
    expect(px).toBeCloseTo(meio.x);
    expect(py).toBeCloseTo(meio.y);
  });

  it('o zoom fica entre 1× e o máximo, e a vista não sai do mundo', () => {
    const args = { pontoMundo: { x: 0, y: 0 }, meio: { x: 200, y: 300 }, ...base };
    expect(zoomDaPinca({ zoomInicial: 1, distanciaInicial: 100, distancia: 40, ...args }).zoom).toBe(1);
    expect(zoomDaPinca({ zoomInicial: 3, distanciaInicial: 100, distancia: 400, max: 4, ...args }).zoom).toBe(4);
    // zoom 2: a vista tem metade do tamanho; o centro anda no máximo um quarto do mundo
    const c = limitarCentro({ x: 5, y: -5 }, 2, 1000, 400, 600);
    expect(c.x).toBeCloseTo(0.1); // (400/2/1000)·(1 − 1/2)
    expect(c.y).toBeCloseTo(-0.15);
    // sem zoom, o centro é sempre o do mundo
    expect(limitarCentro({ x: 0.3, y: 0.2 }, 1, 1000, 400, 600)).toEqual({ x: 0, y: 0 });
  });
});

describe('Ritmo da animação em celulares lentos', () => {
  it('quadros caros no celular: passa a ~30 quadros/s; baratos: volta a 60', () => {
    const r = criarRitmo({ limiteMs: 12, permitido: () => true });
    expect(r.economia).toBe(false);
    for (let i = 0; i < 30; i++) r.medir(25);
    expect(r.economia).toBe(true);
    // a 60 Hz (16,7 ms), desenha um quadro sim, outro não
    let desenhados = 0;
    for (let t = 0; t < 1000; t += 1000 / 60) if (r.deveDesenhar(t)) desenhados++;
    expect(desenhados).toBeGreaterThanOrEqual(28);
    expect(desenhados).toBeLessThanOrEqual(32);
    for (let i = 0; i < 40; i++) r.medir(2);
    expect(r.economia).toBe(false);
    expect(r.deveDesenhar(2000)).toBe(true);
  });

  it('no computador não economiza', () => {
    const r = criarRitmo({ limiteMs: 12, permitido: () => false });
    for (let i = 0; i < 30; i++) r.medir(40);
    expect(r.economia).toBe(false);
  });
});

describe('Gaussímetro no celular', () => {
  it('mostrador menor (só o visor) e recolhido numa linha', () => {
    const completo = tamanhoDoMostrador('completo');
    const compacto = tamanhoDoMostrador('compacto');
    const recolhido = tamanhoDoMostrador('recolhido');
    expect(completo).toEqual(MOSTRADOR_PX);
    expect(compacto.largura * compacto.altura).toBeLessThan(0.6 * completo.largura * completo.altura);
    expect(recolhido.altura).toBeLessThan(compacto.altura / 2);
  });

  it('no celular, o mostrador tem só o botão de recolher; no computador, unidade, eixos e ⓘ', () => {
    const p = partesDoMostrador(10, 20, 'compacto');
    expect(p.recolher).toBeTruthy();
    expect(p.unidades).toEqual([]);
    expect(p.info).toBeNull();
    // o botão fica dentro do mostrador
    const t = tamanhoDoMostrador('compacto');
    expect(p.recolher.x).toBeGreaterThan(10);
    expect(p.recolher.x).toBeLessThan(10 + t.largura);
    const r = partesDoMostrador(10, 20, 'recolhido');
    expect(r.recolher.y).toBeCloseTo(20 + tamanhoDoMostrador('recolhido').altura / 2);
    const c = partesDoMostrador(10, 20);
    expect(c.unidades).toHaveLength(3);
    expect(c.info).toBeTruthy();
    expect(c.recolher).toBeNull();
  });
});

describe('Menos linhas de campo no celular', () => {
  it('densidade menor dá menos linhas (e pelo menos uma por polo)', () => {
    const ima = criarIma('barra', 0, 0, 0);
    const vista = { x0: -0.15, x1: 0.15, y0: -0.15, y1: 0.15 };
    const todas = calcularLinhas([ima], montarFontes([ima]), vista, 2000);
    const menos = calcularLinhas([ima], montarFontes([ima]), vista, 2000, { densidade: 0.6 });
    expect(menos.length).toBeLessThan(todas.length);
    expect(menos.length).toBeGreaterThan(0.4 * todas.length);
    const minimo = calcularLinhas([ima], montarFontes([ima]), vista, 2000, { densidade: 0.01 });
    expect(minimo.length).toBeGreaterThan(0);
  });
});
