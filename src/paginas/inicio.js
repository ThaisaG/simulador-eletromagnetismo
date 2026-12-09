/** Página inicial: lista dos módulos do simulador. */
import { ligarImaDoTopo, pausarForaDaTela, svgDoTopo } from './fundo-topo.js';
import { atracao, ilustracao } from './ilustracoes.js';

const MODULOS = [
  {
    titulo: 'Campo Elétrico',
    descricao: 'Cargas elétricas, linhas de campo e força elétrica.',
    tema: 'eletrico',
    rota: null,
  },
  {
    titulo: 'Campo Magnético',
    descricao:
      'Ímãs (que podem ser quebrados), fio, espira e solenoide, bússolas, gaussímetro com gráficos (µT, mT e G), campo da Terra, régua e as aplicações Materiais no campo magnético e Ressonância Magnética.',
    tema: 'magnetico',
    rota: '#/campo-magnetico',
  },
  {
    titulo: 'Indução Eletromagnética',
    descricao: 'Ímãs em movimento, bobinas e corrente induzida.',
    tema: 'inducao',
    rota: null,
  },
];

/**
 * Microinterações dos cartões: a ilustração se anima com o mouse por cima,
 * com o foco ou ao tocar; com o mouse, o cartão se aproxima um pouco do
 * cursor, como se fosse atraído por um ímã.
 */
function ligarCartoes(lista) {
  const cartoes = [...lista.querySelectorAll('.cartao')];
  const tirarAtivo = (c) => {
    c.classList.remove('ativo');
    c.style.removeProperty('--ax');
    c.style.removeProperty('--ay');
  };
  for (const c of cartoes) {
    c.addEventListener('pointerenter', () => c.classList.add('ativo'));
    c.addEventListener('pointerleave', (ev) => {
      if (ev.pointerType === 'mouse') tirarAtivo(c);
    });
    c.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect();
      const a = atracao(ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2), r.width, r.height);
      c.style.setProperty('--ax', `${a.x.toFixed(1)}px`);
      c.style.setProperty('--ay', `${a.y.toFixed(1)}px`);
    });
  }
  // no celular, tocar num cartão anima só ele
  const aoTocar = (ev) => {
    if (ev.pointerType === 'mouse') return;
    const alvo = ev.target.closest?.('.cartao');
    for (const c of cartoes) if (c !== alvo) tirarAtivo(c);
    alvo?.classList.add('ativo');
  };
  document.addEventListener('pointerdown', aoTocar);
  return () => document.removeEventListener('pointerdown', aoTocar);
}

export function montarInicio(raiz) {
  const cartoes = MODULOS.map((m) => {
    const conteudo = `
      <span class="quadro-ilustracao">${ilustracao(m.tema)}</span>
      <h2>${m.titulo}</h2>
      <p>${m.descricao}</p>
      ${m.rota ? '<span class="acao">Abrir simulação →</span>' : '<span class="selo">Em breve</span>'}
    `;
    return m.rota
      ? `<li><a class="cartao tema-${m.tema}" href="${m.rota}">${conteudo}</a></li>`
      : `<li><div class="cartao tema-${m.tema} desativado" aria-disabled="true">${conteudo}</div></li>`;
  }).join('');

  raiz.innerHTML = `
    <header class="cabecalho">
      ${svgDoTopo()}
      <div class="cabecalho-texto">
        <h1>Laboratório de Eletromagnetismo</h1>
        <p>Experimentos virtuais para o Ensino Médio.</p>
      </div>
      <p class="dica-ima" aria-hidden="true">↔ Arraste o ímã</p>
    </header>
    <main class="inicio">
      <ul class="lista-modulos">${cartoes}</ul>
      <footer class="rodape">
        Projeto de pós-doutorado FAPERN / PROFIS-UFERSA · Mossoró/RN
      </footer>
    </main>
  `;
  const cabecalho = raiz.querySelector('.cabecalho');
  const dica = raiz.querySelector('.dica-ima');
  const limpezas = [
    pausarForaDaTela(cabecalho),
    ligarImaDoTopo(raiz.querySelector('.fundo-topo'), () => dica.classList.add('escondida')),
    ligarCartoes(raiz.querySelector('.lista-modulos')),
  ];
  return () => limpezas.forEach((f) => f());
}
