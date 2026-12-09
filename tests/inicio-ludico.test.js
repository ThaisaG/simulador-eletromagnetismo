import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CAIXA,
  ESCALA,
  POSICAO_INICIAL,
  caminhosDoTopo,
  limitarIma,
  linhasDoTopo,
  svgDoTopo,
  transformacaoDoIma,
} from '../src/paginas/fundo-topo.js';
import { ATRACAO_MAXIMA, TEMAS, atracao, ilustracao, textoAlternativo } from '../src/paginas/ilustracoes.js';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { criarFonte, montarFontes } from '../src/modulos/campo-magnetico/fontes.js';

const css = readFileSync('src/estilo.css', 'utf8');

/** Cosseno entre cada trecho das linhas e o campo B do motor, para o ímã dado. */
function concordanciaComB(ima) {
  const fontes = montarFontes([criarFonte('barra', 0, 0, ima.angulo)]);
  let pior = 1;
  for (const l of linhasDoTopo(ima)) {
    for (let i = 0; i + 1 < l.length; i += 9) {
      const a = l[i];
      const b = l[i + 1];
      const B = campoTotal(fontes, ((a.x + b.x) / 2 - ima.x) / ESCALA, ((a.y + b.y) / 2 - ima.y) / ESCALA);
      const cos = ((b.x - a.x) * B.bx + (b.y - a.y) * B.by) / (Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(B.bx, B.by));
      pior = Math.min(pior, cos);
    }
  }
  return pior;
}

describe('Ímã interativo do topo', () => {
  it('parado, o desenho é o mesmo de antes (linhas na posição inicial)', () => {
    expect(svgDoTopo()).toContain(caminhosDoTopo(POSICAO_INICIAL).linhas);
    expect(svgDoTopo()).toContain(`transform="${transformacaoDoIma(POSICAO_INICIAL)}"`);
  });

  it('arrastado e girado, as linhas acompanham o ímã e seguem o campo B do motor', () => {
    for (const ima of [
      { x: 300, y: 90, angulo: 0 },
      { x: 500, y: 150, angulo: Math.PI / 2 },
      { x: 650, y: 120, angulo: -2.3 },
    ]) {
      const linhas = linhasDoTopo(ima);
      expect(linhas.length).toBeGreaterThan(8);
      expect(concordanciaComB(ima)).toBeGreaterThan(0.95);
      // começam perto do ímã
      const perto = linhas.filter((l) => Math.hypot(l[0].x - ima.x, l[0].y - ima.y) < 80).length;
      expect(perto).toBeGreaterThan(linhas.length / 2);
    }
  });

  it('girar o ímã de 180° inverte o sentido das linhas', () => {
    const a = linhasDoTopo({ x: 610, y: 130, angulo: 0 });
    const b = linhasDoTopo({ x: 610, y: 130, angulo: Math.PI });
    // no eixo, à direita do ímã, B aponta para +x num caso e para −x no outro
    const sentidoEm = (linhas) => {
      let soma = 0;
      for (const l of linhas) {
        for (let i = 0; i + 1 < l.length; i++) {
          if (Math.abs(l[i].y - 130) < 25 && l[i].x > 690 && l[i].x < 760) soma += l[i + 1].x - l[i].x;
        }
      }
      return Math.sign(soma);
    };
    expect(sentidoEm(a)).toBe(1);
    expect(sentidoEm(b)).toBe(-1);
  });

  it('o ímã não sai da faixa', () => {
    const p = limitarIma({ x: -500, y: 9999, angulo: 1 });
    expect(p.x).toBeGreaterThan(0);
    expect(p.y).toBeLessThan(CAIXA.altura);
    expect(p.angulo).toBe(1);
    expect(limitarIma(POSICAO_INICIAL)).toEqual(POSICAO_INICIAL);
  });

  it('tem texto alternativo, recebe foco e mostra a dica "Arraste o ímã"', () => {
    const svg = svgDoTopo();
    expect(svg).toMatch(/class="ima-topo"[^>]*tabindex="0"[^>]*aria-label="Ímã em barra: arraste/);
    expect(svg).toMatch(/class="linhas-topo" aria-hidden="true"/);
    expect(readFileSync('src/paginas/inicio.js', 'utf8')).toContain('Arraste o ímã');
    // arrastar o ímã não rola a página
    expect(css).toMatch(/\.ima-topo\s*{[^}]*touch-action: none/);
  });
});

describe('Ilustrações dos cartões', () => {
  it('há uma ilustração para cada módulo, com texto alternativo', () => {
    expect(TEMAS).toEqual(['eletrico', 'magnetico', 'inducao']);
    for (const t of TEMAS) {
      const svg = ilustracao(t);
      expect(svg).toContain('role="img"');
      expect(svg).toContain(`aria-label="${textoAlternativo(t)}"`);
      expect(svg).toContain(`<title>${textoAlternativo(t)}</title>`);
      expect(svg).not.toMatch(/<image|href=/); // sem imagens externas
    }
    expect(textoAlternativo('eletrico')).toMatch(/cargas/);
    expect(textoAlternativo('magnetico')).toMatch(/bússola/);
    expect(textoAlternativo('inducao')).toMatch(/bobina.*lâmpada/);
    expect(() => ilustracao('outro')).toThrow();
  });

  it('cada módulo tem a sua cor, e os "Em breve" continuam com a etiqueta', () => {
    expect(css).toMatch(/\.tema-eletrico\s*{[^}]*--cor-viva: #f59e0b/);
    expect(css).toMatch(/\.tema-magnetico\s*{[^}]*--cor: #1f4e8c;[^}]*--cor-viva: #c62828/);
    expect(css).toMatch(/\.tema-inducao\s*{[^}]*--cor-viva: #43a047/);
    expect(css).toMatch(/\.cartao\.desativado\s*{[^}]*border: 2px dashed var\(--cor-viva\)/);
    expect(css).not.toMatch(/\.cartao\.desativado\s*{[^}]*opacity/);
    expect(readFileSync('src/paginas/inicio.js', 'utf8')).toContain('<span class="selo">Em breve</span>');
  });

  it('o cartão é "atraído" pelo cursor, só um pouco', () => {
    expect(atracao(0, 0, 300, 400)).toEqual({ x: 0, y: 0 });
    const a = atracao(150, -200, 300, 400);
    expect(a.x).toBeCloseTo(ATRACAO_MAXIMA);
    expect(a.y).toBeLessThan(0);
    const longe = atracao(9999, 9999, 300, 400);
    expect(Math.abs(longe.x)).toBeLessThanOrEqual(ATRACAO_MAXIMA);
    expect(Math.abs(longe.y)).toBeLessThanOrEqual(ATRACAO_MAXIMA);
  });

  it('com "reduzir movimento", os cartões ficam sem animação e sem aproximação', () => {
    const blocos = css.split('@media (prefers-reduced-motion: reduce)').slice(1).join('');
    expect(blocos).toMatch(/\.cartao,\s*\.cartao \*\s*{\s*animation: none !important;\s*transition: none !important;/);
    expect(blocos).toMatch(/\.cartao\s*{\s*transform: none;/);
  });
});
