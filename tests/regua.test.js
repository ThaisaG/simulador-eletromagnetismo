import { describe, it, expect } from 'vitest';
import {
  comprimentoRegua,
  escolherMarcas,
  marcasRegua,
} from '../src/modulos/campo-magnetico/regua.js';

describe('Régua em centímetros', () => {
  it('tela grande: marcas de milímetro e números a cada centímetro', () => {
    // 5000 px/m = 50 px/cm = 5 px/mm
    expect(escolherMarcas(5000)).toEqual({ passoMarcaCm: 0.1, passoRotuloCm: 1 });
  });

  it('tela de celular: marcas a cada meio centímetro', () => {
    // 1200 px/m = 12 px/cm
    expect(escolherMarcas(1200)).toEqual({ passoMarcaCm: 0.5, passoRotuloCm: 2 });
  });

  it('as marcas vão de 0 ao comprimento, com números nos centímetros', () => {
    const m = marcasRegua(1200, 10);
    expect(m[0]).toEqual({ cm: 0, tamanho: 'grande', rotulo: '0' });
    expect(m.at(-1).cm).toBe(10);
    expect(m).toHaveLength(21);
    expect(m.find((x) => x.cm === 0.5).tamanho).toBe('media');
    expect(m.filter((x) => x.rotulo).map((x) => x.rotulo)).toEqual([
      '0', '2', '4', '6', '8', '10',
    ]);
  });

  it('a distância entre marcas corresponde à escala da tela', () => {
    const escala = 2000; // px/m
    const m = marcasRegua(escala, 5);
    const px = (cm) => (cm / 100) * escala;
    expect(px(m[1].cm) - px(m[0].cm)).toBeCloseTo(10); // 0,5 cm = 10 px
  });

  it('o comprimento cabe na tela, entre 5 e 20 cm', () => {
    expect(comprimentoRegua(0.3)).toBe(20);
    expect(comprimentoRegua(0.15)).toBe(10);
    expect(comprimentoRegua(0.05)).toBe(5);
  });
});
