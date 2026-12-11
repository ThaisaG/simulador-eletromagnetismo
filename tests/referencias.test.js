import { describe, it, expect } from 'vitest';
import { REFERENCIAS, cite, citadasEm, htmlReferencias } from '../src/referencias.js';
import { TEXTO_FORCAS_AVANCADO, TEXTO_FORCAS_BASICO } from '../src/modulos/campo-magnetico/forcas-explicadas.js';
import { FORMULAS_AVANCADO, FORMULAS_BASICO } from '../src/modulos/campo-magnetico/textos-calculo.js';
import { TEXTO_GAUSSIMETRO } from '../src/modulos/campo-magnetico/info-gaussimetro.js';

const PAINEIS = {
  'forças, Básico': TEXTO_FORCAS_BASICO,
  'forças, Avançado': TEXTO_FORCAS_AVANCADO,
  'gaussímetro, Básico': FORMULAS_BASICO,
  'gaussímetro, Avançado': FORMULAS_AVANCADO,
  'gaussímetro, Mais informações': TEXTO_GAUSSIMETRO,
};

/** Separa o texto do painel da lista de referências do fim. */
function partes(html) {
  const i = html.lastIndexOf('<ul class="referencias">');
  return { corpo: html.slice(0, i), lista: html.slice(i) };
}

/** Todas as citações (AUTOR, ano) que aparecem no corpo do texto; as que não estão na lista ficam como "?". */
function citacoesNoCorpo(corpo) {
  const conhecidas = Object.values(REFERENCIAS).map((r) => r.citacao);
  return [...corpo.matchAll(/<span class="citacao">\(([^)]*)\)<\/span>/g)].flatMap((m) => {
    const achadas = conhecidas.filter((c) => m[1].includes(c));
    // o parêntese não pode ter nada além das obras da lista (nem página, nem seção)
    expect(m[1].length).toBe(achadas.join('; ').length);
    return achadas;
  });
}

describe('Arquivo único de referências', () => {
  it('cite junta as obras num só parêntese, no formato (AUTOR, ano)', () => {
    expect(cite('griffiths2011', 'nussenzveig2015', 'halliday2016')).toBe(
      '<span class="citacao">(GRIFFITHS, 2011; NUSSENZVEIG, 2015; HALLIDAY; RESNICK; WALKER, 2016)</span>',
    );
    expect(cite('edwards2017')).toContain('(EDWARDS et al., 2017)');
    expect(cite('press2007')).toContain('(PRESS et al., 2007)');
    expect(cite('yung1998')).toContain('(YUNG; LANDECKER; VILLANI, 1998)');
    expect(cite('aarseth2003')).toContain('(AARSETH, 2003)');
    expect(cite('arribas2015')).toContain('(ARRIBAS et al., 2015)');
  });

  it('recusa uma obra que não está na lista', () => {
    expect(() => cite('inventada2020')).toThrow();
  });

  it('a lista sai em ordem alfabética e sem repetições', () => {
    const html = htmlReferencias(['yung1998', 'aarseth2003', 'griffiths2011', 'aarseth2003']);
    const itens = [...html.matchAll(/<li>([A-Z]+)/g)].map((m) => m[1]);
    expect(itens).toEqual(['AARSETH', 'GRIFFITHS', 'YUNG']);
  });

  it('as referências seguem a ABNT, com os dados pedidos', () => {
    expect(REFERENCIAS.griffiths2011.abnt).toContain('3. ed. São Paulo: Pearson, 2011.');
    expect(REFERENCIAS.halliday2016.abnt).toContain('10. ed. Rio de Janeiro: LTC, 2016. v. 3.');
    expect(REFERENCIAS.nussenzveig2015.abnt).toContain('2. ed. São Paulo: Blucher, 2015.');
    expect(REFERENCIAS.edwards2017.abnt).toContain('v. 85, n. 2, p. 130-134, 2017.');
    expect(REFERENCIAS.yung1998.abnt).toContain('v. 9, n. 1, p. 39-52, 1998.');
    expect(REFERENCIAS.press2007.abnt).toContain('3. ed. Cambridge: Cambridge University Press, 2007.');
    expect(REFERENCIAS.aarseth2003.abnt).toContain('Cambridge: Cambridge University Press, 2003.');
    expect(REFERENCIAS.arribas2015.abnt).toContain('v. 36, n. 6, 065002, 2015.');
  });
});

describe('Citações nos painéis', () => {
  for (const [nome, html] of Object.entries(PAINEIS)) {
    it(`${nome}: termina com "Referências", e a lista é exatamente a das obras citadas`, () => {
      const { corpo, lista } = partes(html);
      expect(corpo).toContain('Referências');
      const citadas = new Set(citacoesNoCorpo(corpo));
      const listadas = Object.values(REFERENCIAS)
        .filter((r) => lista.includes(r.abnt))
        .map((r) => r.citacao);
      expect(new Set(listadas)).toEqual(citadas);
      expect(citadasEm(corpo).length).toBe(listadas.length);
    });

    it(`${nome}: nenhuma página ou seção inventada nas citações`, () => {
      for (const c of citacoesNoCorpo(partes(html).corpo)) expect(c).not.toMatch(/p\.|seç|cap\./i);
    });
  }

  it('painel de forças: cada ideia com a sua fonte', () => {
    const b = TEXTO_FORCAS_BASICO;
    expect(b).toContain('(GRIFFITHS, 2011; NUSSENZVEIG, 2015; HALLIDAY; RESNICK; WALKER, 2016)');
    expect(b).toContain('16 vezes menor</strong> <span class="citacao">(YUNG; LANDECKER; VILLANI, 1998)');

    const a = TEXTO_FORCAS_AVANCADO;
    expect(a).toContain('domínios magnéticos');
    expect(a).toMatch(/domínios magnéticos[^<]*<span class="citacao">\(GRIFFITHS, 2011; HALLIDAY; RESNICK; WALKER, 2016\)/);
    expect(a).toMatch(/evita forças infinitas[^]*?\(AARSETH, 2003\)/);
    expect(a).toMatch(/diferenças centrais <span class="citacao">\(PRESS et al\., 2007\)/);
    expect(a).toMatch(/não é uma força central\), mas ainda obedece à 3ª lei <span class="citacao">\(EDWARDS et al\., 2017\)/);
    expect(a).toMatch(/cai com r⁴ <span class="citacao">\(YUNG; LANDECKER; VILLANI, 1998\)/);
    expect(a).toContain('(GRIFFITHS, 2011; NUSSENZVEIG, 2015)');
    // no Avançado, o livro do ensino médio não entra nas fórmulas do dipolo
    expect(a).not.toContain('NUSSENZVEIG, 2015; HALLIDAY');
  });

  it('gaussímetro: dipolo e Biot–Savart nos livros-texto; Hall e celular nas fontes certas', () => {
    for (const t of [FORMULAS_BASICO, FORMULAS_AVANCADO]) {
      expect(t).toContain('(GRIFFITHS, 2011; NUSSENZVEIG, 2015; HALLIDAY; RESNICK; WALKER, 2016)');
    }
    expect(FORMULAS_AVANCADO).toMatch(/contribuições de cada um <span class="citacao">\(GRIFFITHS/);
    expect(TEXTO_GAUSSIMETRO).toMatch(/tensão Hall[^]*?\(HALLIDAY; RESNICK; WALKER, 2016\)/);
    expect(TEXTO_GAUSSIMETRO).toMatch(/celular[^]*?\(ARRIBAS et al\., 2015\)/);
    expect(TEXTO_GAUSSIMETRO).toContain('<h2>Referências</h2>');
  });
});
