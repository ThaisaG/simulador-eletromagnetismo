import { describe, it, expect } from 'vitest';
import { criarIma } from '../src/modulos/campo-magnetico/imas.js';
import { criarCorrente } from '../src/modulos/campo-magnetico/correntes.js';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { montarFontes } from '../src/modulos/campo-magnetico/fontes.js';
import { calcularForcas } from '../src/modulos/campo-magnetico/interacao.js';
import {
  TEXTO_FORCAS_AVANCADO,
  TEXTO_FORCAS_BASICO,
  forcasSobre,
  nomeDoObjeto,
  textoN,
  textosDasForcas,
} from '../src/modulos/campo-magnetico/forcas-explicadas.js';

/** O mesmo campo das correntes que a simulação usa. */
function campoDasCorrentes(objetos) {
  const correntes = objetos.filter((o) => ['fio', 'espira', 'solenoide'].includes(o.tipo));
  if (!correntes.length) return null;
  const f = montarFontes(correntes);
  return (x, y) => campoTotal(f, x, y);
}

describe('Forças sobre o ímã selecionado, fonte por fonte', () => {
  it('a soma das parcelas é a força resultante da simulação (a da seta roxa)', () => {
    const objetos = [
      criarIma('barra', 0, 0, 0.3, 1),
      criarIma('ferradura', 0.09, 0.04, 2, 1.2),
      criarIma('disco', -0.05, 0.07, -1, 0.5),
      criarCorrente('fio', 0.02, -0.08, 0),
    ];
    const todas = calcularForcas(objetos, campoDasCorrentes(objetos)).porIma;
    for (const alvo of objetos.filter((o) => o.tipo !== 'fio')) {
      const d = forcasSobre(alvo, objetos);
      const f = todas.get(alvo);
      const escala = Math.hypot(f.fx, f.fy) + 1e-12;
      expect(Math.abs(d.total.fx - f.fx) / escala).toBeLessThan(1e-6);
      expect(Math.abs(d.total.fy - f.fy) / escala).toBeLessThan(1e-6);
      expect(Math.abs(d.total.tau - f.tau)).toBeLessThan(1e-6 * (Math.abs(f.tau) + 1e-9));
      // uma parcela para cada outro objeto, nenhuma do próprio ímã
      expect(d.parcelas).toHaveLength(objetos.length - 1);
      expect(d.parcelas.some((p) => p.fonte === alvo)).toBe(false);
    }
  });

  it('um ímã sozinho: nenhuma parcela e força zero', () => {
    const ima = criarIma('barra', 0, 0, 0, 1);
    const d = forcasSobre(ima, [ima]);
    expect(d.parcelas).toEqual([]);
    expect(d.total).toEqual({ fx: 0, fy: 0, tau: 0 });
    expect(d.momento).toBe(ima.momento);
    const t = textosDasForcas(d, [ima]);
    expect(t.linhas).toEqual([]);
    expect(t.direcao).toBeNull();
    expect(t.torque).toBeNull();
  });

  it('correntes e objetos vazios não são alvo', () => {
    const fio = criarCorrente('fio', 0, 0, 0);
    expect(forcasSobre(fio, [fio])).toBeNull();
    expect(forcasSobre(null, [])).toBeNull();
  });

  it('"dobrando a distância, a força fica cerca de 16 vezes menor"', () => {
    const forca = (d) => {
      const a = criarIma('disco', 0, 0, 0, 1);
      const b = criarIma('disco', d, 0, 0, 1);
      const p = forcasSobre(a, [a, b]).parcelas[0];
      return Math.hypot(p.fx, p.fy);
    };
    const razao = forca(0.1) / forca(0.2);
    expect(razao).toBeGreaterThan(15);
    expect(razao).toBeLessThan(16.5);
  });

  it('atrai e repele, com y para cima na tabela', () => {
    // dois discos em fila, com os polos alinhados: atraem
    const a = criarIma('disco', 0, 0, 0, 1);
    const b = criarIma('disco', 0.06, 0, 0, 1);
    const t = textosDasForcas(forcasSobre(a, [a, b]), [a, b]);
    expect(t.linhas[0].efeito).toBe('atrai');
    expect(t.direcao).toBe('0°'); // puxado para a direita, para o outro disco
    // um embaixo do outro (y do mundo para baixo): a força para baixo aparece com Fy < 0
    const c = criarIma('disco', 0, 0.06, Math.PI / 2, 1);
    const d = criarIma('disco', 0, 0, Math.PI / 2, 1);
    const dados = forcasSobre(d, [c, d]);
    expect(dados.total.fy).toBeGreaterThan(0); // no mundo, para baixo
    const t2 = textosDasForcas(dados, [c, d]);
    expect(t2.linhas[0].fy.startsWith('-')).toBe(true);
    expect(t2.direcao).toBe('-90°');
    // invertendo um deles, repelem
    const e = criarIma('disco', 0.06, 0, Math.PI, 1);
    expect(textosDasForcas(forcasSobre(a, [a, e]), [a, e]).linhas[0].efeito).toBe('repele');
  });

  it('números em português, com 2 algarismos', () => {
    expect(textoN(0.0012345)).toBe('0,0012 N');
    expect(textoN(1e-12)).toBe('0 N');
  });

  it('nomes numerados quando há mais de um igual', () => {
    const a = criarIma('disco', 0, 0, 0, 1);
    const b = criarIma('disco', 0.1, 0, 0, 1);
    const c = criarIma('barra', 0.2, 0, 0, 1);
    expect(nomeDoObjeto(b, [a, b, c])).toMatch(/ 2$/);
    expect(nomeDoObjeto(c, [a, b, c])).not.toMatch(/\d$/);
  });

  it('os textos das abas', () => {
    expect(TEXTO_FORCAS_BASICO).toContain('cerca de <strong>16 vezes menor</strong>');
    expect(TEXTO_FORCAS_BASICO).toContain('a força de contato (que não é desenhada) os segura no lugar');
    expect(TEXTO_FORCAS_AVANCADO).toContain(
      'A suavização ε é uma aproximação do modelo: imita o fato de que ímãs reais não são pontos e evita forças infinitas quando eles se encostam.',
    );
    for (const t of ['U = −m<sub>a</sub> · B<sub>b</sub>', 'F = −∇U', 'τ = m × B + r × F', '3ª lei de Newton', 'desconsiderado']) expect(TEXTO_FORCAS_AVANCADO).toContain(t);
  });
});
