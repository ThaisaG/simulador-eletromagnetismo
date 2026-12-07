import { describe, it, expect } from 'vitest';
import {
  AGULHA,
  emRepouso,
  frequenciaNatural,
  normalizarAngulo,
  passoAgulha,
  precisaAvisoSemTerra,
} from '../src/modulos/campo-magnetico/agulha.js';
import { campoTerra } from '../src/modulos/campo-magnetico/fisica.js';

/** Simula a agulha por `segundos`, em quadros de 1/60 s, guardando o desvio. */
function simular(agulha, campo, segundos, dt = 1 / 60) {
  const alvo = Math.atan2(campo.by, campo.bx);
  const desvios = [];
  for (let t = 0; t < segundos; t += dt) {
    passoAgulha(agulha, campo, dt);
    desvios.push(normalizarAngulo(agulha.angulo - alvo));
  }
  return desvios;
}

/** Picos (máximos de |desvio|) entre duas passagens pelo zero. */
function picos(desvios) {
  const lista = [];
  let maior = 0;
  for (let i = 1; i < desvios.length; i++) {
    maior = Math.max(maior, Math.abs(desvios[i]));
    if (Math.sign(desvios[i]) !== Math.sign(desvios[i - 1])) {
      lista.push(maior);
      maior = 0;
    }
  }
  return lista;
}

describe('Agulha da bússola avulsa', () => {
  const terra = campoTerra(25); // aponta para o norte (para cima na tela)

  it('acaba apontando na direção do campo (norte, com só a Terra)', () => {
    const agulha = { angulo: 0, velocidade: 0 }; // começa apontando para o leste
    simular(agulha, terra, 15);
    expect(Math.abs(normalizarAngulo(agulha.angulo + Math.PI / 2))).toBeLessThan(0.01);
    expect(emRepouso(agulha, terra)).toBe(true);
  });

  it('tem inércia: passa da direção do campo e oscila', () => {
    const desvios = simular({ angulo: 0, velocidade: 0 }, terra, 6);
    // o desvio troca de sinal várias vezes (vai e volta)
    expect(picos(desvios).length).toBeGreaterThanOrEqual(3);
  });

  it('é amortecida: cada oscilação é menor que a anterior', () => {
    const p = picos(simular({ angulo: 0, velocidade: 0 }, terra, 6));
    for (let i = 1; i < Math.min(p.length, 5); i++) expect(p[i]).toBeLessThan(p[i - 1]);
  });

  it('campo mais forte faz a agulha oscilar mais rápido', () => {
    expect(frequenciaNatural(100e-6)).toBeGreaterThan(frequenciaNatural(25e-6));
    // com 4× o campo, a frequência dobra (ω0 ∝ √B)
    expect(frequenciaNatural(100e-6) / frequenciaNatural(25e-6)).toBeCloseTo(2);
    // mas tem um limite, para a animação continuar visível
    expect(frequenciaNatural(1)).toBe(AGULHA.omegaMaxima);
  });

  it('gira pelo caminho mais curto', () => {
    // agulha em 170°, campo em −170°: a diferença é de só 20°
    const agulha = { angulo: (170 * Math.PI) / 180, velocidade: 0 };
    const campo = { bx: Math.cos((-170 * Math.PI) / 180), by: Math.sin((-170 * Math.PI) / 180) };
    passoAgulha(agulha, { bx: campo.bx * 25e-6, by: campo.by * 25e-6 }, 0.05);
    expect(agulha.velocidade).toBeGreaterThan(0); // sentido anti-horário, rumo a 180°
  });

  it('sem campo nenhum, não há para onde apontar: a agulha só vai parando', () => {
    const agulha = { angulo: 1, velocidade: 2 };
    simular(agulha, { bx: 0, by: 0 }, 10);
    expect(Math.abs(agulha.velocidade)).toBeLessThan(0.01);
    expect(emRepouso(agulha, { bx: 0, by: 0 })).toBe(true);
  });

  it('continua estável com passos grandes e campo muito forte', () => {
    const campo = { bx: 0.01, by: 0 }; // 10 000 µT, junto a um ímã
    const agulha = { angulo: 2.5, velocidade: 0 };
    simular(agulha, campo, 10, 0.1);
    expect(Number.isFinite(agulha.angulo)).toBe(true);
    expect(Math.abs(agulha.angulo)).toBeLessThan(0.01);
  });
});

describe('Ângulos', () => {
  it('normalizarAngulo devolve valores entre −π e π', () => {
    expect(normalizarAngulo(3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(normalizarAngulo(-3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(normalizarAngulo(Math.PI / 2 + 4 * Math.PI)).toBeCloseTo(Math.PI / 2);
    expect(normalizarAngulo(-0.3)).toBeCloseTo(-0.3);
  });
});

describe('Aviso "sem o campo da Terra"', () => {
  it('aparece com a Terra desligada e a bússola longe dos ímãs', () => {
    expect(precisaAvisoSemTerra({ bx: 2e-6, by: 0 }, false)).toBe(true);
    expect(precisaAvisoSemTerra({ bx: 0, by: 0 }, false)).toBe(true);
  });

  it('não aparece perto de um ímã', () => {
    expect(precisaAvisoSemTerra({ bx: 300e-6, by: 0 }, false)).toBe(false);
  });

  it('não aparece com a Terra ligada', () => {
    expect(precisaAvisoSemTerra({ bx: 0, by: 0 }, true)).toBe(false);
  });
});
