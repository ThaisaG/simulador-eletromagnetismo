/**
 * Celular ou computador: consultas de tamanho de tela usadas pelas cenas
 * (as mesmas das regras de CSS) e ajudas para telas pequenas.
 */

/** Celular em pé (até 520 px de largura) ou deitado (até 500 px de altura). */
export const CONSULTA_CELULAR = '(max-width: 520px), (orientation: landscape) and (max-height: 500px)';
/** Celular deitado (paisagem): simulação à esquerda, controles à direita. */
export const CONSULTA_DEITADO = '(orientation: landscape) and (max-height: 500px)';

const consulta = (q) => globalThis.matchMedia?.(q) ?? null;
const celular = consulta(CONSULTA_CELULAR);
const deitado = consulta(CONSULTA_DEITADO);

export const ehCelular = () => !!celular?.matches;
export const ehDeitado = () => !!deitado?.matches;

/**
 * Ritmo da animação: se os quadros ficam caros num celular simples, passa a
 * desenhar a cerca de 30 quadros por segundo (e volta a 60 quando sobra
 * tempo). A física continua usando o tempo real, então nada fica mais lento.
 *
 * @param {object} [op]
 * @param {number} [op.limiteMs] custo médio de um quadro (ms) acima do qual economiza
 * @param {() => boolean} [op.permitido] só economiza quando isto é verdade (padrão: no celular)
 */
export function criarRitmo({ limiteMs = 12, permitido = ehCelular } = {}) {
  let media = 0;
  let economia = false;
  let ultimo = -Infinity;
  return {
    /** Chame no começo do quadro: false = pule este (desenhe no próximo). */
    deveDesenhar(agora) {
      if (!economia) return true;
      if (agora - ultimo < 30) return false;
      ultimo = agora;
      return true;
    },
    /** Tempo (ms) gasto para desenhar o último quadro. */
    medir(ms) {
      media = media * 0.85 + ms * 0.15;
      if (!economia && media > limiteMs && permitido()) economia = true;
      else if (economia && (media < limiteMs * 0.4 || !permitido())) economia = false;
    },
    get economia() {
      return economia;
    },
    get media() {
      return media;
    },
  };
}

/**
 * Botão que recolhe o painel de controles das cenas (só aparece no celular,
 * pelo CSS). `corpo` recebe a classe "painel-recolhido".
 */
export function htmlAlcaPainel(nome = 'controles') {
  return `<button type="button" class="alca-painel" data-acao="recolher-painel" aria-expanded="true">
    <span class="alca-icone" aria-hidden="true">▾</span><span data-saida="alca-painel">Recolher os ${nome}</span></button>`;
}

export function ligarAlcaPainel(corpo, nome = 'controles') {
  const botao = corpo.querySelector('.alca-painel');
  if (!botao) return () => {};
  const alternar = () => {
    const recolher = !corpo.classList.contains('painel-recolhido');
    corpo.classList.toggle('painel-recolhido', recolher);
    botao.setAttribute('aria-expanded', String(!recolher));
    botao.querySelector('.alca-icone').textContent = recolher ? '▴' : '▾';
    botao.querySelector('[data-saida="alca-painel"]').textContent = `${recolher ? 'Mostrar' : 'Recolher'} os ${nome}`;
  };
  botao.addEventListener('click', alternar);
  return () => botao.removeEventListener('click', alternar);
}

/**
 * Geometria do gesto de dois dedos: distância, ângulo e ponto do meio.
 * @param {{x:number,y:number}} a
 * @param {{x:number,y:number}} b
 */
export function geometriaDosDedos(a, b) {
  return {
    distancia: Math.hypot(b.x - a.x, b.y - a.y),
    angulo: Math.atan2(b.y - a.y, b.x - a.x),
    meio: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  };
}

/** Diferença entre dois ângulos, entre −π e π. */
export function diferencaDeAngulo(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * Zoom da pinça: novo zoom (entre `min` e `max`) e o centro da vista que
 * mantém sob os dedos o ponto do mundo que estava sob eles no começo.
 * Tudo em metros; `escalaBase` em px/m; (largura, altura) da tela em px.
 * O centro fica limitado para a vista não sair do mundo (a vista sem zoom).
 */
export function zoomDaPinca({ zoomInicial, distanciaInicial, distancia, pontoMundo, meio, escalaBase, largura, altura, min = 1, max = 4 }) {
  const zoom = Math.min(max, Math.max(min, (zoomInicial * distancia) / Math.max(1, distanciaInicial)));
  const escala = escalaBase * zoom;
  const centro = {
    x: pontoMundo.x - (meio.x - largura / 2) / escala,
    y: pontoMundo.y - (meio.y - altura / 2) / escala,
  };
  return { zoom, centro: limitarCentro(centro, zoom, escalaBase, largura, altura) };
}

/** Mantém a vista com zoom dentro do mundo visível sem zoom. */
export function limitarCentro(centro, zoom, escalaBase, largura, altura) {
  const folgaX = (largura / 2 / escalaBase) * (1 - 1 / zoom);
  const folgaY = (altura / 2 / escalaBase) * (1 - 1 / zoom);
  return {
    x: Math.max(-folgaX, Math.min(folgaX, centro.x)),
    y: Math.max(-folgaY, Math.min(folgaY, centro.y)),
  };
}
