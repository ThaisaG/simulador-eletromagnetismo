import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAIXA, CENTRO, ESCALA, caminhoSvg, linhasDoTopo, svgDoTopo } from '../src/paginas/fundo-topo.js';
import { BARRA } from '../src/modulos/campo-magnetico/imas.js';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { criarFonte, montarFontes } from '../src/modulos/campo-magnetico/fontes.js';

describe('Topo da página inicial', () => {
  it('o novo nome aparece na página, na aba e no app instalável', () => {
    const inicio = readFileSync('src/paginas/inicio.js', 'utf8');
    expect(inicio).toContain('<h1>Laboratório de Eletromagnetismo</h1>');
    expect(inicio).toContain('<p>Experimentos virtuais para o Ensino Médio.</p>');
    expect(inicio).not.toContain('sem internet');
    expect(readFileSync('index.html', 'utf8')).toContain('<title>Laboratório de Eletromagnetismo</title>');
    expect(readFileSync('vite.config.js', 'utf8')).toContain("name: 'Laboratório de Eletromagnetismo'");
  });

  const linhas = linhasDoTopo();
  const meia = (BARRA.comprimento / 2) * ESCALA;

  it('as linhas de campo saem do ímã e ficam na metade direita da faixa', () => {
    expect(linhas.length).toBeGreaterThanOrEqual(10);
    const meiaAltura = (BARRA.largura / 2) * ESCALA;
    for (const l of linhas) {
      // cada ponta fica no ímã ou fora da faixa (o sentido N → S é testado abaixo)
      for (const p of [l[0], l[l.length - 1]]) {
        const noIma = Math.abs(p.x - CENTRO.x) < meia + 8 && Math.abs(p.y - CENTRO.y) < meiaAltura + 8;
        const fora = p.x < CAIXA.largura / 2 || p.x > CAIXA.largura || p.y < 0 || p.y > CAIXA.altura;
        expect(noIma || fora).toBe(true);
      }
      for (const p of l) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThan(CAIXA.largura / 2 - 0.15 * (CAIXA.largura / 2) - 5); // margem do traçado
      }
    }
  });

  it('as linhas seguem o campo do motor do simulador (sentido de B, do N para o S)', () => {
    const barra = criarFonte('barra', 0, 0, 0);
    const fontes = montarFontes([barra]);
    for (const l of linhas) {
      for (let i = 0; i + 1 < l.length; i += 7) {
        const a = l[i];
        const b = l[i + 1];
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const B = campoTotal(fontes, (m.x - CENTRO.x) / ESCALA, (m.y - CENTRO.y) / ESCALA);
        const cos = ((b.x - a.x) * B.bx + (b.y - a.y) * B.by) / (Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(B.bx, B.by));
        expect(cos).toBeGreaterThan(0.95);
      }
    }
  });

  it('o desenho é decorativo e leve, e a animação respeita "reduzir movimento"', () => {
    const svg = svgDoTopo();
    expect(svg).toContain('aria-hidden="true"');
    expect(svg.length).toBeLessThan(60000);
    expect(caminhoSvg([{ x: 1, y: 2 }, { x: 3.04, y: 4 }])).toBe('M1 2L3 4');
    const css = readFileSync('src/estilo.css', 'utf8');
    expect(css).toMatch(/\.cabecalho\s*{[^}]*background: #042c53/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*{\s*\.pontos-topo\s*{\s*display: none/);
  });
});
