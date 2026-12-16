/**
 * Referências bibliográficas dos textos explicativos do simulador.
 *
 * Cada obra tem:
 *  - citacao: o autor e o ano, como aparecem dentro dos parênteses de uma
 *    citação no texto (sistema autor-data da ABNT NBR 10520);
 *  - abnt: a referência completa, no formato da ABNT NBR 6023, em HTML
 *    (o destaque do título vai em negrito).
 *
 * Para citar no texto, use cite('griffiths2011', 'nussenzveig2015'); para a
 * lista do fim de um painel, use htmlReferencias([...]) com as obras citadas.
 */

export const REFERENCIAS = {
  aarseth2003: {
    citacao: 'AARSETH, 2003',
    abnt: 'AARSETH, S. J. <strong>Gravitational N-body simulations</strong>: tools and algorithms. Cambridge: Cambridge University Press, 2003.',
  },
  arribas2015: {
    citacao: 'ARRIBAS et al., 2015',
    abnt: 'ARRIBAS, E.; ESCOBAR, I.; SUAREZ, C. P.; NAJERA, A.; BELÉNDEZ, A. Measurement of the magnetic field of small magnets with a smartphone: a very economical laboratory practice for introductory physics courses. <strong>European Journal of Physics</strong>, v. 36, n. 6, 065002, 2015.',
  },
  edwards2017: {
    citacao: 'EDWARDS et al., 2017',
    abnt: 'EDWARDS, B. F.; RIFFE, D. M.; JI, J.-Y.; BOOTH, W. A. Interactions between uniformly magnetized spheres. <strong>American Journal of Physics</strong>, v. 85, n. 2, p. 130-134, 2017.',
  },
  furlani2001: {
    citacao: 'FURLANI, 2001',
    abnt: 'FURLANI, E. P. <strong>Permanent magnet and electromechanical devices</strong>: materials, analysis, and applications. San Diego: Academic Press, 2001.',
  },
  griffiths2011: {
    citacao: 'GRIFFITHS, 2011',
    abnt: 'GRIFFITHS, D. J. <strong>Eletrodinâmica</strong>. 3. ed. São Paulo: Pearson, 2011.',
  },
  halliday2016: {
    citacao: 'HALLIDAY; RESNICK; WALKER, 2016',
    abnt: 'HALLIDAY, D.; RESNICK, R.; WALKER, J. <strong>Fundamentos de física</strong>: eletromagnetismo. 10. ed. Rio de Janeiro: LTC, 2016. v. 3.',
  },
  nussenzveig2015: {
    citacao: 'NUSSENZVEIG, 2015',
    abnt: 'NUSSENZVEIG, H. M. <strong>Curso de física básica 3</strong>: eletromagnetismo. 2. ed. São Paulo: Blucher, 2015.',
  },
  press2007: {
    citacao: 'PRESS et al., 2007',
    abnt: 'PRESS, W. H.; TEUKOLSKY, S. A.; VETTERLING, W. T.; FLANNERY, B. P. <strong>Numerical recipes</strong>: the art of scientific computing. 3. ed. Cambridge: Cambridge University Press, 2007.',
  },
  yung1998: {
    citacao: 'YUNG; LANDECKER; VILLANI, 1998',
    abnt: 'YUNG, K. W.; LANDECKER, P. B.; VILLANI, D. D. An analytic solution for the force between two magnetic dipoles. <strong>Magnetic and Electrical Separation</strong>, v. 9, n. 1, p. 39-52, 1998.',
  },
};

function obra(id) {
  const r = REFERENCIAS[id];
  if (!r) throw new Error(`Referência desconhecida: ${id}`);
  return r;
}

/** Citação no texto: cite('griffiths2011', 'nussenzveig2015') → "(GRIFFITHS, 2011; NUSSENZVEIG, 2015)". */
export function cite(...ids) {
  return `<span class="citacao">(${ids.map((id) => obra(id).citacao).join('; ')})</span>`;
}

/**
 * Seção "Referências" no fim de um painel, em ordem alfabética.
 * titulo: 'h2' nas janelas de informação; senão, um parágrafo em negrito,
 * como os outros títulos dos painéis de cálculo.
 */
export function htmlReferencias(ids, { titulo = 'p' } = {}) {
  const itens = [...new Set(ids)]
    .map(obra)
    .sort((a, b) => a.abnt.localeCompare(b.abnt, 'pt-BR'))
    .map((r) => `  <li>${r.abnt}</li>`)
    .join('\n');
  const cabecalho = titulo === 'h2' ? '<h2>Referências</h2>' : '<p class="titulo-referencias"><strong>Referências</strong></p>';
  return `${cabecalho}\n<ul class="referencias">\n${itens}\n</ul>`;
}

/** Os ids das obras citadas num texto já montado (para a lista do fim). */
export function citadasEm(html) {
  return Object.keys(REFERENCIAS).filter((id) => html.includes(`${REFERENCIAS[id].citacao})`) || html.includes(`${REFERENCIAS[id].citacao};`));
}
