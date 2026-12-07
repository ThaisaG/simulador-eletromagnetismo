import { describe, it, expect } from 'vitest';
import {
  DURACAO_PULSO,
  GAMA_MHZ_POR_T,
  avancar,
  campoNaPosicao,
  criarProtons,
  eficienciaRessonancia,
  emRessonancia,
  equilibrar,
  frequenciaDoProton,
  frequenciaLarmor,
  inclinacaoMedia,
  sinalDaBobina,
  tolerancia,
  vezesCampoTerra,
} from '../src/modulos/ressonancia/fisica.js';

describe('Frequência de Larmor: f = 42,58 MHz/T × B0', () => {
  it('1 T → 42,58 MHz', () => {
    expect(frequenciaLarmor(1)).toBeCloseTo(42.58, 10);
    expect(GAMA_MHZ_POR_T).toBe(42.58);
  });

  it('1,5 T → cerca de 63,9 MHz', () => {
    expect(frequenciaLarmor(1.5)).toBeCloseTo(63.87, 10);
    expect(frequenciaLarmor(1.5)).toBeCloseTo(63.9, 1);
  });

  it('3 T → cerca de 127,7 MHz (perto da faixa das rádios FM, 88 a 108 MHz)', () => {
    expect(frequenciaLarmor(3)).toBeCloseTo(127.74, 10);
    expect(frequenciaLarmor(3)).toBeCloseTo(127.7, 1);
  });

  it('é proporcional ao campo: dobrar B0 dobra a frequência', () => {
    for (const b of [0.5, 0.8, 1.2, 1.5]) {
      expect(frequenciaLarmor(2 * b)).toBeCloseTo(2 * frequenciaLarmor(b), 10);
    }
    expect(frequenciaLarmor(0)).toBe(0);
  });

  it('1,5 a 3 T são dezenas de milhares de vezes o campo da Terra', () => {
    expect(vezesCampoTerra(1.5)).toBeCloseTo(30000, 6);
    expect(vezesCampoTerra(3)).toBeCloseTo(60000, 6);
  });
});

describe('Condição de ressonância', () => {
  const fL = frequenciaLarmor(1.5); // 63,87 MHz

  it('há ressonância quando o pulso tem a frequência de Larmor', () => {
    expect(emRessonancia(fL, fL)).toBe(true);
    expect(eficienciaRessonancia(fL, fL)).toBe(1);
  });

  it('a tolerância é pequena: 0,5% (cerca de 0,32 MHz com 1,5 T)', () => {
    expect(tolerancia(fL)).toBeCloseTo(0.319, 3);
    expect(emRessonancia(fL + 0.3, fL)).toBe(true);
    expect(emRessonancia(fL - 0.3, fL)).toBe(true);
    expect(emRessonancia(fL + 0.4, fL)).toBe(false);
    expect(emRessonancia(fL - 0.4, fL)).toBe(false);
  });

  it('frequências erradas não entram em ressonância', () => {
    expect(emRessonancia(50, fL)).toBe(false);
    expect(emRessonancia(127.74, fL)).toBe(false); // a de 3 T não serve para 1,5 T
    expect(emRessonancia(frequenciaLarmor(3), frequenciaLarmor(3))).toBe(true);
    expect(emRessonancia(64, 0)).toBe(false); // sem campo, não há ressonância
  });

  it('fora da ressonância, o pulso quase não age (como empurrar um balanço fora do ritmo)', () => {
    expect(eficienciaRessonancia(fL + 3 * tolerancia(fL), fL)).toBeLessThan(0.011);
    expect(eficienciaRessonancia(50, fL)).toBeLessThan(1e-4);
    // quanto mais perto da frequência certa, mais efeito
    const e = [2, 1, 0.5, 0].map((k) => eficienciaRessonancia(fL + k * tolerancia(fL), fL));
    for (let i = 1; i < e.length; i++) expect(e[i]).toBeGreaterThan(e[i - 1]);
  });
});

describe('Animação: o pulso de rádio inclina os prótons', () => {
  const cenaBase = { b0Ligado: true, b0: 1.5, gradiente: false, doisTecidos: false, voltar: false };

  /** Aplica um pulso completo e devolve os prótons. */
  function pulsar(fPulso, extra = {}) {
    const protons = criarProtons();
    equilibrar(protons);
    const cena = { ...cenaBase, ...extra, pulso: true, fPulso, fasePulso: 0 };
    for (let t = 0; t < DURACAO_PULSO; t += 0.02) avancar(protons, cena, 0.02);
    return { protons, cena };
  }

  it('na frequência de Larmor, os prótons ficam deitados (90°) e no mesmo passo', () => {
    const { protons } = pulsar(frequenciaLarmor(1.5));
    for (const p of protons) expect(p.alfa * (180 / Math.PI)).toBeCloseTo(90, 0);
    // no mesmo passo: o sinal da bobina fica forte
    const amplitude = Math.hypot(
      sinalDaBobina(protons),
      protons.reduce((s, p) => s + Math.sin(p.alfa) * Math.sin(p.fase), 0) / protons.length,
    );
    expect(amplitude).toBeGreaterThan(0.9);
  });

  it('com a frequência errada, quase nada acontece', () => {
    const antes = criarProtons();
    equilibrar(antes);
    const { protons } = pulsar(frequenciaLarmor(1.5) * 1.05); // 5% acima
    for (let i = 0; i < protons.length; i++) {
      expect(Math.abs(protons[i].alfa - antes[i].alfa) * (180 / Math.PI)).toBeLessThan(1);
    }
  });

  it('depois do pulso, os prótons voltam e o sinal diminui; o tecido A volta antes do B', () => {
    const { protons, cena } = pulsar(frequenciaLarmor(1.5), { doisTecidos: true });
    Object.assign(cena, { pulso: false, voltar: true });
    const deA = (p) => p.tecido === 'A';
    const deB = (p) => p.tecido === 'B';
    for (let t = 0; t < 2; t += 0.02) avancar(protons, cena, 0.02);
    const incA = inclinacaoMedia(protons, deA);
    const incB = inclinacaoMedia(protons, deB);
    expect(incA).toBeLessThan(incB); // A já voltou mais
    // o sinal (amplitude da oscilação) do tecido A some antes
    const amplitude = (filtro) => {
      let max = 0;
      for (let t = 0; t < 1; t += 0.02) {
        avancar(protons, cena, 0.02);
        max = Math.max(max, Math.abs(sinalDaBobina(protons, filtro)));
      }
      return max;
    };
    const aA = amplitude(deA);
    const aB = amplitude(deB);
    expect(aB).toBeGreaterThan(aA);
  });
});

describe('Gradiente: cada região gira numa frequência diferente', () => {
  it('o campo aumenta de um lado para o outro da fatia', () => {
    expect(campoNaPosicao(1.5, -1, true)).toBeLessThan(1.5);
    expect(campoNaPosicao(1.5, 0, true)).toBe(1.5);
    expect(campoNaPosicao(1.5, 1, true)).toBeGreaterThan(1.5);
    expect(campoNaPosicao(1.5, 1, false)).toBe(1.5);
  });

  it('escolhendo a frequência do pulso, só uma faixa (coluna) entra em ressonância', () => {
    const protons = criarProtons();
    const cena = { b0: 1.5, gradiente: true };
    const colunas = [...new Set(protons.map((p) => p.coluna))];
    for (const c of colunas) {
      const f = frequenciaDoProton(protons.find((p) => p.coluna === c), cena);
      const ressoam = new Set(protons.filter((p) => emRessonancia(f, frequenciaDoProton(p, cena))).map((p) => p.coluna));
      expect([...ressoam]).toEqual([c]);
    }
  });

  it('sem gradiente, todos os prótons ressoam juntos', () => {
    const protons = criarProtons();
    const cena = { b0: 1.5, gradiente: false };
    const f = frequenciaLarmor(1.5);
    expect(protons.every((p) => emRessonancia(f, frequenciaDoProton(p, cena)))).toBe(true);
  });
});
