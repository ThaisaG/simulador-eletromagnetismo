/** Página "Sobre": objetivo, autoria, apoio, licença e como citar. */
import {
  AUTORIA,
  DOI,
  LOGOS,
  NOME_DO_APP,
  REPOSITORIO,
  SITE,
  SUPERVISAO,
  textoDaCitacao,
} from './conteudo.js';
import { rodape } from './rodape.js';

/** Logotipo oficial ou, enquanto o arquivo não chega, um espaço reservado. */
function logo({ nome, arquivo }) {
  if (arquivo) {
    return `<li class="logo"><img src="${import.meta.env.BASE_URL}${arquivo}" alt="Logotipo da ${nome}"></li>`;
  }
  return `<li class="logo reservado"><span>Espaço para o logotipo da ${nome}</span></li>`;
}

export function montarSobre(raiz) {
  const citacao = textoDaCitacao();
  raiz.innerHTML = `
    <main class="pagina-sobre">
      <a class="voltar-inicio" href="#/">← Início</a>
      <h1>Sobre o ${NOME_DO_APP}</h1>

      <section aria-labelledby="sobre-objetivo">
        <h2 id="sobre-objetivo">Objetivo</h2>
        <p>O ${NOME_DO_APP} é um simulador web aberto e gratuito, feito para apoiar o
        ensino de Eletromagnetismo no Ensino Médio das escolas públicas de Mossoró/RN.
        Com ele, estudantes e professores montam experimentos virtuais com ímãs,
        bússolas, fios, espiras, solenoides e gaussímetros, e veem o campo magnético
        que normalmente não se enxerga.</p>
        <p>Ele roda no navegador do celular ou do computador, sem instalação.</p>
      </section>

      <section aria-labelledby="sobre-autoria">
        <h2 id="sobre-autoria">Autoria</h2>
        <dl class="ficha">
          <dt>Autoria</dt><dd>${AUTORIA}</dd>
          <dt>Supervisão</dt><dd>${SUPERVISAO}</dd>
          <dt>Vínculo</dt><dd>Projeto de pós-doutorado – PROFIS/UFERSA, Mossoró/RN</dd>
        </dl>
      </section>

      <section aria-labelledby="sobre-apoio">
        <h2 id="sobre-apoio">Apoio</h2>
        <p>Projeto desenvolvido com apoio da FAPERN.</p>
        <ul class="logos">${LOGOS.map(logo).join('')}</ul>
      </section>

      <section aria-labelledby="sobre-licenca">
        <h2 id="sobre-licenca">Licença e código</h2>
        <p>O código é aberto, sob a <a href="${REPOSITORIO}/blob/main/LICENSE" target="_blank" rel="noopener">licença MIT</a>:
        qualquer pessoa pode usar, copiar, modificar e distribuir, mantendo o aviso de autoria.</p>
        <p>Repositório: <a href="${REPOSITORIO}" target="_blank" rel="noopener">${REPOSITORIO.replace('https://', '')}</a></p>
      </section>

      <section aria-labelledby="sobre-citar">
        <h2 id="sobre-citar">Como citar</h2>
        <p>Se usar o laboratório em aulas, materiais ou trabalhos, cite assim:</p>
        <blockquote class="citacao" data-saida="citacao">${citacao}</blockquote>
        <p class="nota-doi">DOI: <strong>${DOI ?? 'em breve'}</strong> · Endereço: <a href="${SITE}">${SITE}</a></p>
        <button type="button" class="botao secundario" data-acao="copiar-citacao">Copiar a citação</button>
        <span class="copiado" role="status" data-saida="copiado"></span>
      </section>
    </main>
    ${rodape()}
  `;

  const botao = raiz.querySelector('[data-acao="copiar-citacao"]');
  const saida = raiz.querySelector('[data-saida="copiado"]');
  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(citacao);
      saida.textContent = 'Citação copiada.';
    } catch {
      // sem acesso à área de transferência: seleciona o texto para copiar à mão
      const faixa = document.createRange();
      faixa.selectNodeContents(raiz.querySelector('[data-saida="citacao"]'));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(faixa);
      saida.textContent = 'Texto selecionado: copie com Ctrl+C (ou segure o dedo).';
    }
  });
  return () => {};
}
