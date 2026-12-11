import { describe, it, expect } from 'vitest';
import { campoTotal, MU0 } from '../src/modulos/campo-magnetico/fisica.js';
import { biotSavartNumerico, campoFioInfinito } from '../src/modulos/campo-magnetico/biot-savart.js';
import { criarFonte, dentroDaFonte, montarFontes, sobreAFonte } from '../src/modulos/campo-magnetico/fontes.js';
import { FIO_DEITADO } from '../src/modulos/campo-magnetico/correntes.js';
import { medirNaSonda, separarFontes } from '../src/modulos/campo-magnetico/calculo.js';
import { medirAoLongoDaLinha } from '../src/modulos/campo-magnetico/medidas.js';

/** Fio deitado com centro (x, y), direção `angulo` e as medidas dadas. */
function fioDeitado({ x = 0, y = 0, angulo = 0, comprimento = 0.16, altura = 0.01, corrente = 5, sentido = 1 } = {}) {
  const f = criarFonte('fioDeitado', x, y, angulo);
  Object.assign(f, { comprimento, altura, corrente, sentido });
  return f;
}

const campo = (objetos, x, y) => campoTotal(montarFontes(objetos), x, y);
const modulo3d = (b) => Math.hypot(b.bx, b.by, b.bz ?? 0);

/** O caminho do fio em 3D (z entra na tela; o fio fica em z = −altura). */
function caminhoDoFio(f, n = 20000) {
  const ux = Math.cos(f.angulo);
  const uy = Math.sin(f.angulo);
  const pontos = [];
  for (let k = 0; k <= n; k++) {
    const s = -f.comprimento / 2 + (k / n) * f.comprimento;
    pontos.push({ x: f.x + s * ux, y: f.y + s * uy, z: -f.altura });
  }
  return pontos;
}

describe('Fio deitado na mesa: lei de Biot–Savart em 3D', () => {
  it('logo abaixo de um fio longo, |B| ≈ μ0·i/(2π·h), sendo h a altura do fio', () => {
    for (const altura of [0.005, 0.01, 0.02, 0.05]) {
      for (const corrente of [1, 5, 10]) {
        const f = fioDeitado({ x: 0.03, y: -0.02, angulo: 0.7, comprimento: 100, altura, corrente });
        const b = campo([f], f.x, f.y); // bem embaixo do meio do fio
        const esperado = (MU0 * corrente) / (2 * Math.PI * altura);
        expect(modulo3d(b) / esperado).toBeCloseTo(1, 5);
        expect(campoFioInfinito(corrente, altura)).toBeCloseTo(esperado, 15);
        // logo abaixo do fio, o campo fica todo no plano da mesa
        expect(Math.abs(b.bz) / esperado).toBeLessThan(1e-9);
      }
    }
  });

  it('o fio do simulador (16 cm, 1 cm de altura) já dá quase o valor do fio longo embaixo do meio', () => {
    const f = fioDeitado();
    const b = campo([f], 0, 0);
    expect(modulo3d(b) / campoFioInfinito(5, 0.01)).toBeGreaterThan(0.99);
    expect(modulo3d(b) / campoFioInfinito(5, 0.01)).toBeLessThan(1);
  });

  it('embaixo do fio, a parte no plano da tela é perpendicular ao fio (as bússolas ficam atravessadas)', () => {
    const f = fioDeitado({ angulo: 1.1, comprimento: 0.2 });
    const ux = Math.cos(f.angulo);
    const uy = Math.sin(f.angulo);
    for (const s of [-0.06, -0.02, 0, 0.03, 0.07]) {
      const b = campo([f], s * ux, s * uy);
      expect(Math.abs(b.bx * ux + b.by * uy) / Math.hypot(b.bx, b.by)).toBeLessThan(1e-12);
    }
  });

  it('inverter a corrente inverte o campo (as três componentes)', () => {
    const ida = fioDeitado({ x: 0.01, y: 0.02, angulo: -0.4 });
    const volta = fioDeitado({ x: 0.01, y: 0.02, angulo: -0.4, sentido: -1 });
    for (const [x, y] of [[0.01, 0.02], [0.04, 0.03], [-0.05, 0.08], [0.12, -0.03]]) {
      const a = campo([ida], x, y);
      const b = campo([volta], x, y);
      expect(b.bx).toBeCloseTo(-a.bx, 15);
      expect(b.by).toBeCloseTo(-a.by, 15);
      expect(b.bz).toBeCloseTo(-a.bz, 15);
      expect(Math.abs(a.bx) + Math.abs(a.by) + Math.abs(a.bz)).toBeGreaterThan(0);
    }
  });

  it('o campo "abraça" o fio: Bz sai da tela (⊙) de um lado e entra (⊗) do outro', () => {
    // corrente para a direita na tela; o lado de cima da tela tem y < 0
    const f = fioDeitado({ comprimento: 0.3 });
    for (const d of [0.005, 0.01, 0.03, 0.06]) {
      const cima = campo([f], 0.02, -d);
      const baixo = campo([f], 0.02, d);
      // z interno entra na tela: bz < 0 = saindo (⊙)
      expect(cima.bz).toBeLessThan(0);
      expect(baixo.bz).toBeGreaterThan(0);
      expect(baixo.bz).toBeCloseTo(-cima.bz, 15);
      // a parte no plano é a mesma dos dois lados (aponta para o mesmo lado)
      expect(baixo.bx).toBeCloseTo(cima.bx, 15);
      expect(baixo.by).toBeCloseTo(cima.by, 15);
    }
    // regra da mão direita: corrente para a direita, fio acima da mesa →
    // embaixo dele o campo aponta para o norte da tela (para cima, y < 0)
    expect(campo([f], 0, 0).by).toBeLessThan(0);
  });

  it('confere com a soma numérica da lei de Biot–Savart, perto e longe do fio (também além das pontas)', () => {
    const f = fioDeitado({ x: 0.02, y: -0.01, angulo: 0.6, comprimento: 0.12, altura: 0.015, corrente: 7 });
    const caminho = caminhoDoFio(f);
    for (const [x, y] of [[0.02, -0.01], [0.05, 0.02], [-0.04, -0.05], [0.09, 0.03], [0.1, 0.1], [-0.12, 0.02]]) {
      const exato = campo([f], x, y);
      const numerico = biotSavartNumerico(caminho, f.corrente, { x, y, z: 0 });
      const escala = modulo3d(exato);
      expect(Math.abs(exato.bx - numerico.bx) / escala).toBeLessThan(1e-6);
      expect(Math.abs(exato.by - numerico.by) / escala).toBeLessThan(1e-6);
      expect(Math.abs(exato.bz - numerico.bz) / escala).toBeLessThan(1e-6);
    }
  });

  it('confere com a fórmula dos livros B = μ0·i/(4π·d)·(sen θ2 − sen θ1)', () => {
    const f = fioDeitado({ comprimento: 0.1, altura: 0.02, corrente: 4 });
    const x = 0.03; // ao longo do fio
    const s = 0.015; // distância na mesa até a reta do fio
    const d = Math.hypot(f.altura, s);
    const sen2 = (0.05 - x) / Math.hypot(0.05 - x, d);
    const sen1 = (-0.05 - x) / Math.hypot(-0.05 - x, d);
    const esperado = ((MU0 * f.corrente) / (4 * Math.PI * d)) * (sen2 - sen1);
    expect(modulo3d(campo([f], x, s)) / esperado).toBeCloseTo(1, 12);
  });

  it('desligado, o fio não cria campo; e soma-se aos outros campos (superposição)', () => {
    const f = fioDeitado();
    f.ligado = false;
    const b = campo([f], 0.01, 0.01);
    expect(b.bx).toBe(0);
    expect(b.by).toBe(0);
    expect(b.bz).toBe(0);
    const a = fioDeitado({ angulo: 0.3 });
    const c = fioDeitado({ y: 0.04, angulo: 2 });
    const junto = campo([a, c], 0.02, 0.01);
    const sa = campo([a], 0.02, 0.01);
    const sc = campo([c], 0.02, 0.01);
    expect(junto.bx).toBeCloseTo(sa.bx + sc.bx, 15);
    expect(junto.bz).toBeCloseTo(sa.bz + sc.bz, 15);
  });

  it('sem fios deitados, o campo continua só no plano (sem bz)', () => {
    const b = campo([criarFonte('fio', 0, 0), criarFonte('barra', 0.05, 0)], 0.02, 0.03);
    expect(b.bz).toBeUndefined();
  });

  it('valores padrão: altura de 1 cm, ajustável; o fio passa por cima (não há "dentro do fio" na mesa)', () => {
    const f = criarFonte('fioDeitado', 0, 0, 0);
    expect(f.altura).toBe(0.01);
    expect(FIO_DEITADO.altura.padrao).toBe(0.01);
    expect(f.comprimento).toBe(FIO_DEITADO.comprimento.padrao);
    expect(f.ligado).toBe(true);
    expect(dentroDaFonte(f, 0, 0)).toBe(false);
    // tocar sobre o fio seleciona; além das pontas, não
    expect(sobreAFonte(f, 0.05, 0.001)).toBe(true);
    expect(sobreAFonte(f, 0.1, 0)).toBe(false);
  });
});

describe('O gaussímetro mede também Bz quando há fios deitados', () => {
  it('Bz positivo saindo da tela, |B| com as três componentes; girar a sonda não muda Bz', () => {
    const f = fioDeitado({ comprimento: 0.3 });
    const separadas = separarFontes([f]);
    const m = medirNaSonda(separadas, 0.01, -0.02, -Math.PI / 2, 'tela');
    const b = campo([f], 0.01, -0.02);
    expect(m.leitura.bz).toBeCloseTo(-b.bz * 1e6, 9); // saindo da tela = positivo
    expect(m.leitura.bz).toBeGreaterThan(0); // lado de cima da tela: ⊙
    expect(m.leitura.b).toBeCloseTo(modulo3d(b) * 1e6, 9);
    expect(m.parcelas[0].bz).toBeCloseTo(-b.bz, 15);
    const girada = medirNaSonda(separadas, 0.01, -0.02, 0.8, 'sonda');
    expect(girada.leitura.bz).toBeCloseTo(m.leitura.bz, 9);
    expect(girada.leitura.b).toBeCloseTo(m.leitura.b, 9);
  });

  it('sem fios deitados, o visor continua com Bx, By e |B| (sem Bz)', () => {
    const m = medirNaSonda(separarFontes([criarFonte('barra', 0, 0)]), 0.06, 0, -Math.PI / 2, 'tela');
    expect(m.leitura.bz).toBeUndefined();
    expect(m.total.bz).toBeUndefined();
  });

  it('o gráfico B × distância usa o |B| em 3D', () => {
    const f = fioDeitado({ comprimento: 0.3 });
    const pontos = medirAoLongoDaLinha([f], { x: 0, y: -0.05 }, { x: 0, y: 0.05 }, { n: 11 });
    const meio = pontos[5]; // embaixo do fio
    expect(meio.b).toBeCloseTo(modulo3d(campo([f], 0, 0)) * 1e6, 6);
    const lado = pontos[3]; // 2 cm ao lado do fio
    expect(lado.b).toBeCloseTo(modulo3d(campo([f], 0, -0.02)) * 1e6, 6);
    expect(lado.bTeorico).toBeCloseTo(lado.b, 6);
  });
});
