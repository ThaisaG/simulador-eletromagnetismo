/** Rodapé comum da página inicial e da página "Sobre". */
import { REPOSITORIO, RODAPE } from './conteudo.js';

export function rodape() {
  return `
    <footer class="rodape">
      <p>${RODAPE}</p>
      <p class="links-rodape">
        <a href="#/sobre">Sobre o projeto</a>
        <span aria-hidden="true">·</span>
        <a href="${REPOSITORIO}" target="_blank" rel="noopener">Código no GitHub<span class="sr-only"> (abre em outra aba)</span></a>
      </p>
    </footer>`;
}
