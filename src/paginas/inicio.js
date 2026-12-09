/** Página inicial do Laboratório de Magnetismo. */
import {
  APLICACOES,
  EXPERIMENTOS,
  MODULO_PRINCIPAL,
  NOME_DO_APP,
  PARA_O_PROFESSOR,
  PROXIMOS_MODULOS,
  SUBTITULO,
} from './conteudo.js';
import { icone } from './icones.js';
import { svgDoFundo } from './fundo-campo.js';
import { rodape } from './rodape.js';

/** Cartão pequeno: um link, ou um cartão apagado com a etiqueta "em breve". */
function cartao(item) {
  const conteudo = `
    ${icone(item.icone, item.titulo)}
    <div class="texto-cartao">
      <h3>${item.titulo}${item.rota ? '' : ' <span class="selo">em breve</span>'}</h3>
      <p>${item.descricao}</p>
    </div>`;
  return item.rota
    ? `<li><a class="cartao-pequeno" href="${item.rota}">${conteudo}</a></li>`
    : `<li><div class="cartao-pequeno em-breve">${conteudo}</div></li>`;
}

function secao(id, titulo, descricao, itens) {
  return `
    <section class="secao-inicio" aria-labelledby="${id}">
      <h2 id="${id}">${titulo}</h2>
      ${descricao ? `<p class="descricao-secao">${descricao}</p>` : ''}
      <ul class="grade-cartoes">${itens.map(cartao).join('')}</ul>
    </section>`;
}

export function montarInicio(raiz) {
  const m = MODULO_PRINCIPAL;
  raiz.innerHTML = `
    <header class="topo-inicio">
      ${svgDoFundo()}
      <div class="topo-conteudo">
        <h1>${NOME_DO_APP}</h1>
        <p class="subtitulo">${SUBTITULO}</p>
      </div>
    </header>
    <main class="inicio">
      <section class="destaque" aria-labelledby="titulo-destaque">
        ${icone('campo-magnetico', 'Ímã em barra com linhas de campo')}
        <div class="texto-destaque">
          <p class="sobretitulo">Módulo</p>
          <h2 id="titulo-destaque">${m.titulo}</h2>
          <p>${m.frase}</p>
        </div>
        <a class="botao-grande" href="${m.rota}">${m.botao} <span aria-hidden="true">→</span></a>
      </section>

      <section class="proximos" aria-labelledby="titulo-proximos">
        <h2 id="titulo-proximos">Próximos módulos</h2>
        <ul>
          ${PROXIMOS_MODULOS.map(
            (p) => `<li>${icone(p.icone, p.titulo)}<span><strong>${p.titulo}</strong> <span class="selo">em breve</span><br>${p.descricao}</span></li>`,
          ).join('')}
        </ul>
      </section>

      ${secao('titulo-experimentos', 'Experimentos', 'Cada cartão abre o laboratório já montado para o experimento.', EXPERIMENTOS)}
      ${secao('titulo-aplicacoes', 'Aplicações', 'O magnetismo no dia a dia, na medicina e na tecnologia.', APLICACOES)}
      ${secao('titulo-professor', 'Para o professor', null, PARA_O_PROFESSOR)}
    </main>
    ${rodape()}
  `;
  return () => {};
}
