/**
 * Versão do simulador: para celular ou para computador.
 *
 * Por padrão ("Automático"), a versão segue o tamanho da tela: as regras
 * de CSS e o código das cenas usam a largura e a altura da janela. A pessoa
 * pode forçar uma das versões pelo botão 📱/💻 no topo de todas as telas; a
 * escolha fica salva no aparelho.
 *  - "Versão para celular" num computador: o simulador aparece numa moldura
 *    da largura de um celular, no meio da tela (para o professor ver
 *    exatamente o que os alunos veem). Num celular, nada muda.
 *  - "Versão para computador" num celular: a página é desenhada com 1024 px
 *    de largura (como a opção "site para computador" do navegador).
 */

const CHAVE = 'simulador-versao';

export const VERSOES = {
  auto: 'Automático',
  celular: 'Versão para celular',
  computador: 'Versão para computador',
};

/** Largura (px) da página na "Versão para computador" aberta num celular. */
export const LARGURA_COMPUTADOR = 1024;

/** Larguras de celulares comuns, para a moldura. */
export const LARGURAS_MOLDURA = [360, 390, 412, 430];

/** Telas até esta largura (ou, deitadas, até esta altura) usam a versão para celular. */
const LIMITE_CELULAR = 520;
const LIMITE_ALTURA_DEITADO = 500;

/** Preferência salva: 'auto' (padrão), 'celular' ou 'computador'. */
export function lerPreferencia(armazenamento = globalThis.localStorage) {
  try {
    const v = armazenamento?.getItem(CHAVE);
    return v === 'celular' || v === 'computador' ? v : 'auto';
  } catch {
    return 'auto'; // armazenamento bloqueado (modo privado de alguns navegadores)
  }
}

export function salvarPreferencia(versao, armazenamento = globalThis.localStorage) {
  try {
    if (versao === 'celular' || versao === 'computador') armazenamento?.setItem(CHAVE, versao);
    else armazenamento?.removeItem(CHAVE);
  } catch {
    // sem armazenamento: a escolha vale só até recarregar
  }
}

/** O aparelho é um celular? (pelo tamanho da tela física, em px CSS) */
export const aparelhoCelular = (larguraTela, alturaTela) => Math.min(larguraTela, alturaTela) <= LIMITE_ALTURA_DEITADO;

/** Uma janela deste tamanho usa a versão para celular, no modo automático? */
export const janelaDeCelular = (largura, altura) =>
  largura <= LIMITE_CELULAR || (largura > altura && altura <= LIMITE_ALTURA_DEITADO);

/**
 * Como montar a página:
 *  - 'normal': como sempre (o CSS segue o tamanho da janela);
 *  - 'moldura': o simulador dentro de uma moldura de celular;
 *  - 'largo': página de 1024 px de largura (versão para computador num celular).
 */
export function modoDeExibicao(preferencia, larguraTela, alturaTela, dentroDaMoldura = false) {
  if (dentroDaMoldura) return 'normal';
  const celular = aparelhoCelular(larguraTela, alturaTela);
  if (preferencia === 'celular' && !celular) return 'moldura';
  if (preferencia === 'computador' && celular) return 'largo';
  return 'normal';
}

/** Versão que está valendo agora: 'celular' ou 'computador'. */
export function versaoAtual(preferencia, largura, altura) {
  if (preferencia !== 'auto') return preferencia;
  return janelaDeCelular(largura, altura) ? 'celular' : 'computador';
}

const ICONE = { celular: '📱', computador: '💻' };

/** Botão 📱/💻 com o menu de escolha (vai no topo de todas as telas). */
export function htmlBotaoVersao() {
  return `
    <div class="versao">
      <button type="button" class="botao-versao" data-acao="versao" aria-expanded="false" aria-haspopup="true">
        <span class="icone-versao" aria-hidden="true"></span><span class="somente-leitor" data-saida="versao"></span>
      </button>
      <div class="menu-versao" role="menu" hidden>
        <p class="titulo-menu-versao">Versão do simulador</p>
        ${Object.entries(VERSOES)
          .map(
            ([v, nome]) =>
              `<button type="button" role="menuitemradio" class="item-versao" data-versao="${v}" aria-checked="false"><span class="marca-versao" aria-hidden="true"></span>${v === 'auto' ? '⚙️' : ICONE[v]} ${nome}</button>`,
          )
          .join('')}
        <p class="nota-versao" data-saida="nota-versao"></p>
      </div>
    </div>`;
}

/**
 * Liga o botão de versão de uma tela. `aoEscolher(v)` é chamado com a nova
 * preferência (por padrão, salva e recarrega a página de cima).
 * Devolve uma função que desliga os eventos.
 */
export function ligarBotaoVersao(caixa, aoEscolher = escolherVersao) {
  const botao = caixa.querySelector('.botao-versao');
  const menu = caixa.querySelector('.menu-versao');
  const atualizar = () => {
    const pref = lerPreferencia();
    const atual = versaoAtual(pref, window.innerWidth, window.innerHeight);
    caixa.querySelector('.icone-versao').textContent = ICONE[atual];
    const texto = `${VERSOES[atual]}${pref === 'auto' ? ' (automático)' : ''}. Trocar a versão do simulador`;
    caixa.querySelector('[data-saida="versao"]').textContent = texto;
    botao.title = texto;
    for (const item of menu.querySelectorAll('[data-versao]')) {
      item.setAttribute('aria-checked', String(item.dataset.versao === pref));
    }
    caixa.querySelector('[data-saida="nota-versao"]').textContent =
      pref === 'auto'
        ? `Automático: a versão segue o tamanho da tela (agora: ${VERSOES[atual].toLowerCase()}).`
        : 'A escolha fica salva neste aparelho. Escolha "Automático" para desfazer.';
  };
  const abrir = (aberto) => {
    menu.hidden = !aberto;
    botao.setAttribute('aria-expanded', String(aberto));
    if (aberto) atualizar();
  };
  const aoClicar = (ev) => {
    const item = ev.target.closest('[data-versao]');
    if (item) {
      abrir(false);
      if (item.dataset.versao !== lerPreferencia()) aoEscolher(item.dataset.versao);
      return;
    }
    if (ev.target.closest('.botao-versao')) abrir(menu.hidden);
  };
  const aoTocarFora = (ev) => {
    if (!menu.hidden && !caixa.contains(ev.target)) abrir(false);
  };
  const aoTeclar = (ev) => {
    if (ev.key === 'Escape' && !menu.hidden) {
      abrir(false);
      botao.focus();
    }
  };
  caixa.addEventListener('click', aoClicar);
  document.addEventListener('pointerdown', aoTocarFora);
  document.addEventListener('keydown', aoTeclar);
  window.addEventListener('resize', atualizar);
  atualizar();
  return () => {
    document.removeEventListener('pointerdown', aoTocarFora);
    document.removeEventListener('keydown', aoTeclar);
    window.removeEventListener('resize', atualizar);
  };
}

/** Salva a escolha e recarrega a página (a de cima, se estiver na moldura). */
export function escolherVersao(versao) {
  salvarPreferencia(versao);
  let alvo = window;
  try {
    if (window.top && window.top !== window && window.top.location.origin === location.origin) alvo = window.top;
  } catch {
    alvo = window;
  }
  // recarrega no mesmo lugar (sem o "?moldura", se houver)
  if (alvo.location.search) alvo.location.replace(alvo.location.pathname + alvo.location.hash);
  else alvo.location.reload();
}

/** Está dentro da moldura de celular? */
export const dentroDaMoldura = () => new URLSearchParams(location.search).has('moldura');

/**
 * Aplica a versão escolhida antes de montar a página.
 * Devolve true se a página virou a moldura (e não deve montar o simulador).
 */
export function aplicarVersao(raiz) {
  const pref = lerPreferencia();
  const modo = modoDeExibicao(pref, screen.width, screen.height, dentroDaMoldura());
  if (dentroDaMoldura()) document.documentElement.classList.add('na-moldura');
  if (modo === 'largo') {
    document.querySelector('meta[name="viewport"]')?.setAttribute('content', `width=${LARGURA_COMPUTADOR}`);
  }
  if (modo === 'moldura') {
    montarMoldura(raiz);
    return true;
  }
  return false;
}

/** A página de cima: o simulador numa moldura de celular, centralizada. */
function montarMoldura(raiz) {
  document.documentElement.classList.add('com-moldura');
  let largura = Number(sessionStorageSeguro('moldura-largura')) || 390;
  if (!LARGURAS_MOLDURA.includes(largura)) largura = 390;
  let deitado = sessionStorageSeguro('moldura-deitado') === '1';
  raiz.innerHTML = `
    <div class="moldura-pagina">
      <div class="moldura-barra" role="toolbar" aria-label="Versão para celular">
        <strong>📱 Versão para celular</strong>
        <label>Largura
          <select data-acao="largura-moldura" aria-label="Largura da tela do celular">
            ${LARGURAS_MOLDURA.map((w) => `<option value="${w}">${w} px</option>`).join('')}
          </select>
        </label>
        <button type="button" class="botao pequeno secundario" data-acao="girar-moldura" aria-pressed="false">⟳ Deitar o celular</button>
        <button type="button" class="botao pequeno" data-acao="sair-moldura">💻 Sair da versão para celular</button>
      </div>
      <div class="moldura-celular">
        <iframe title="Simulador na versão para celular"></iframe>
      </div>
    </div>`;
  const quadro = raiz.querySelector('iframe');
  const caixa = raiz.querySelector('.moldura-celular');
  const seletor = raiz.querySelector('[data-acao="largura-moldura"]');
  const girar = raiz.querySelector('[data-acao="girar-moldura"]');
  seletor.value = String(largura);
  const ALTURA = { 360: 740, 390: 844, 412: 915, 430: 932 };
  const ajustar = () => {
    const w = deitado ? ALTURA[largura] : largura;
    const h = deitado ? largura : ALTURA[largura];
    // cabe na janela: diminui (sem mudar o tamanho em px CSS de dentro)
    const livreW = window.innerWidth - 32;
    const livreH = window.innerHeight - raiz.querySelector('.moldura-barra').offsetHeight - 32;
    const k = Math.min(1, livreW / (w + 24), livreH / (h + 24));
    caixa.style.width = `${w}px`;
    caixa.style.height = `${h}px`;
    caixa.style.transform = k < 1 ? `scale(${k})` : '';
    caixa.style.marginBottom = k < 1 ? `${-(1 - k) * (h + 24)}px` : '';
    girar.setAttribute('aria-pressed', String(deitado));
  };
  quadro.src = `${location.pathname}?moldura=1${location.hash}`;
  // o endereço de cima acompanha a tela de dentro (para recarregar no mesmo lugar)
  quadro.addEventListener('load', () => {
    try {
      const dentro = quadro.contentWindow;
      const sincronizar = () => {
        history.replaceState(null, '', location.pathname + dentro.location.hash);
        document.title = `📱 ${dentro.document.title}`;
      };
      dentro.addEventListener('hashchange', sincronizar);
      sincronizar();
    } catch {
      // outra origem: sem sincronizar
    }
  });
  seletor.addEventListener('change', () => {
    largura = Number(seletor.value);
    guardarSessao('moldura-largura', String(largura));
    ajustar();
  });
  girar.addEventListener('click', () => {
    deitado = !deitado;
    guardarSessao('moldura-deitado', deitado ? '1' : '0');
    ajustar();
  });
  raiz.querySelector('[data-acao="sair-moldura"]').addEventListener('click', () => escolherVersao('auto'));
  window.addEventListener('resize', ajustar);
  ajustar();
}

function sessionStorageSeguro(chave) {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

function guardarSessao(chave, valor) {
  try {
    sessionStorage.setItem(chave, valor);
  } catch {
    // sem armazenamento
  }
}
