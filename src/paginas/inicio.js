/** Página inicial: lista dos módulos do simulador. */
import { pausarForaDaTela, svgDoTopo } from './fundo-topo.js';

const MODULOS = [
  {
    titulo: 'Campo Elétrico',
    descricao: 'Cargas elétricas, linhas de campo e força elétrica.',
    icone: '⊕',
    rota: null,
  },
  {
    titulo: 'Campo Magnético',
    descricao:
      'Ímãs (que podem ser quebrados), fio, espira e solenoide, bússolas, gaussímetro com gráficos (µT, mT e G), campo da Terra, régua e as aplicações Materiais no campo magnético e Ressonância Magnética.',
    icone: '<span class="mini-ima"><span>S</span><span>N</span></span>',
    rota: '#/campo-magnetico',
  },
  {
    titulo: 'Indução Eletromagnética',
    descricao: 'Ímãs em movimento, bobinas e corrente induzida.',
    icone: '⟳',
    rota: null,
  },
];

export function montarInicio(raiz) {
  const cartoes = MODULOS.map((m) => {
    const conteudo = `
      <span class="icone-modulo" aria-hidden="true">${m.icone}</span>
      <h2>${m.titulo}</h2>
      <p>${m.descricao}</p>
      ${m.rota ? '<span class="acao">Abrir simulação →</span>' : '<span class="selo">Em breve</span>'}
    `;
    return m.rota
      ? `<li><a class="cartao" href="${m.rota}">${conteudo}</a></li>`
      : `<li><div class="cartao desativado" aria-disabled="true">${conteudo}</div></li>`;
  }).join('');

  raiz.innerHTML = `
    <header class="cabecalho">
      ${svgDoTopo()}
      <div class="cabecalho-texto">
        <h1>Laboratório de Eletromagnetismo</h1>
        <p>Experimentos virtuais para o Ensino Médio.</p>
      </div>
    </header>
    <main class="inicio">
      <ul class="lista-modulos">${cartoes}</ul>
      <footer class="rodape">
        Projeto de pós-doutorado FAPERN / PROFIS-UFERSA · Mossoró/RN
      </footer>
    </main>
  `;
  return pausarForaDaTela(raiz.querySelector('.cabecalho'));
}
