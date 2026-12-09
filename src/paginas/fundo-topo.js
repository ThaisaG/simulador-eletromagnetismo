/**
 * Ilustração do topo da página inicial: um ímã em barra com as linhas de
 * campo dele, calculadas pelo próprio motor do simulador (as mesmas funções
 * que desenham as linhas no módulo Campo Magnético), e desenhadas uma única
 * vez em SVG.
 *
 * O movimento (pontinhos correndo ao longo das linhas, do N para o S) é só
 * uma animação CSS: leve no celular, parada quando o topo sai da tela e
 * desligada quando o sistema pede para reduzir o movimento.
 *
 * O ímã pode ser arrastado (e girado pela bolinha na ponta do N) com o mouse,
 * o dedo ou o teclado; as linhas são recalculadas a cada quadro em que ele
 * se move. Se ninguém mexer, nada é recalculado.
 */
import { criarFonte, montarFontes } from '../modulos/campo-magnetico/fontes.js';
import { BARRA } from '../modulos/campo-magnetico/imas.js';
import { calcularLinhas } from '../modulos/campo-magnetico/linhas.js';

/** Tamanho do desenho (unidades do viewBox). */
export const CAIXA = { largura: 800, altura: 260 };
/** Centro inicial do ímã no desenho e quantas unidades vale 1 metro. */
export const CENTRO = { x: 610, y: 130 };
export const ESCALA = 1400; // a barra de 8 cm fica com 112 unidades
/** Posição inicial do ímã: { x, y } no desenho e ângulo (rad) do S para o N. */
export const POSICAO_INICIAL = { x: CENTRO.x, y: CENTRO.y, angulo: 0 };
/** Até onde o centro do ímã pode ir (para não sumir da faixa). */
const LIMITES = { x0: 90, x1: CAIXA.largura - 60, y0: 30, y1: CAIXA.altura - 30 };

/**
 * Limita a posição do ímã à faixa.
 * @param {{x:number,y:number,angulo:number}} ima
 */
export function limitarIma({ x, y, angulo }) {
  return {
    x: Math.min(LIMITES.x1, Math.max(LIMITES.x0, x)),
    y: Math.min(LIMITES.y1, Math.max(LIMITES.y0, y)),
    angulo,
  };
}

/**
 * Linhas de campo do ímã em barra, em unidades do desenho, no sentido de B
 * (saem do N e entram no S), calculadas pelo motor do simulador.
 * Na posição inicial ocupam a metade direita do desenho; com o ímã
 * arrastado, a área das linhas acompanha o ímã.
 */
export function linhasDoTopo(ima = POSICAO_INICIAL) {
  const barra = criarFonte('barra', 0, 0, ima.angulo);
  const x0 = Math.max(0, Math.min(CAIXA.largura / 2, ima.x - (CENTRO.x - CAIXA.largura / 2)));
  const vista = {
    x0: (x0 - ima.x) / ESCALA,
    x1: (CAIXA.largura - ima.x) / ESCALA,
    y0: -ima.y / ESCALA,
    y1: (CAIXA.altura - ima.y) / ESCALA,
  };
  return calcularLinhas([barra], montarFontes([barra]), vista, ESCALA).map((linha) =>
    linha.map((p) => ({ x: ima.x + p.x * ESCALA, y: ima.y + p.y * ESCALA })),
  );
}

const num = (v) => Math.round(v * 10) / 10;

/** "M x y L x y ..." de uma linha (um ponto a cada `pular`). */
export function caminhoSvg(pontos, pular = 2) {
  const usados = pontos.filter((_, i) => i % pular === 0 || i === pontos.length - 1);
  return usados.map((p, i) => `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`).join('');
}

/** Os <path> das linhas e dos pontinhos que andam sobre elas. */
export function caminhosDoTopo(ima = POSICAO_INICIAL) {
  const caminhos = linhasDoTopo(ima).map((l) => caminhoSvg(l));
  return {
    linhas: caminhos.map((d) => `<path d="${d}"/>`).join(''),
    pontos: caminhos.map((d, i) => `<path d="${d}" style="animation-delay:${-((i * 1.7) % 6).toFixed(1)}s"/>`).join(''),
  };
}

/** transform="..." do grupo do ímã. */
export const transformacaoDoIma = (ima) =>
  `translate(${num(ima.x)} ${num(ima.y)}) rotate(${num((ima.angulo * 180) / Math.PI)})`;

/** Distância (unidades do desenho) da bolinha de girar até o centro do ímã. */
export const RAIO_GIRO = (BARRA.comprimento / 2) * ESCALA + 16;

export const TEXTO_DO_IMA =
  'Ímã em barra: arraste para mover e arraste a bolinha na ponta do polo N para girar. No teclado, as setas movem e as teclas Q e E giram.';

let caminhosIniciais = null;

/** O SVG da ilustração. Só o ímã recebe toques e foco; as linhas são decorativas. */
export function svgDoTopo() {
  caminhosIniciais ??= caminhosDoTopo();
  const c = BARRA.comprimento * ESCALA;
  const a = BARRA.largura * ESCALA;
  return `<svg class="fundo-topo" viewBox="0 0 ${CAIXA.largura} ${CAIXA.altura}" preserveAspectRatio="xMaxYMid meet" focusable="false">
    <g class="linhas-topo" aria-hidden="true">${caminhosIniciais.linhas}</g>
    <g class="pontos-topo" aria-hidden="true">${caminhosIniciais.pontos}</g>
    <g class="ima-topo" transform="${transformacaoDoIma(POSICAO_INICIAL)}" tabindex="0" role="img" aria-label="${TEXTO_DO_IMA}">
      <rect class="pega" x="${-c / 2 - 14}" y="${-a / 2 - 14}" width="${c + 28}" height="${a + 28}" rx="12"/>
      <rect x="${-c / 2}" y="${-a / 2}" width="${c / 2}" height="${a}" fill="#1f4e8c"/>
      <rect x="0" y="${-a / 2}" width="${c / 2}" height="${a}" fill="#c62828"/>
      <rect class="contorno" x="${-c / 2}" y="${-a / 2}" width="${c}" height="${a}"/>
      <text x="${-c / 4}" y="0">S</text>
      <text x="${c / 4}" y="0">N</text>
      <g class="giro">
        <line x1="${c / 2}" y1="0" x2="${RAIO_GIRO}" y2="0"/>
        <circle class="bolinha" cx="${RAIO_GIRO}" cy="0" r="5"/>
        <circle class="pega-giro" cx="${RAIO_GIRO}" cy="0" r="16"/>
      </g>
    </g>
  </svg>`;
}

/**
 * Liga o arraste do ímã do topo. `aoMexer` é chamado na primeira vez que o
 * ímã sai do lugar (para esconder a dica). Devolve a função de limpeza.
 */
export function ligarImaDoTopo(svg, aoMexer = () => {}) {
  const grupo = svg.querySelector('.ima-topo');
  const linhas = svg.querySelector('.linhas-topo');
  const pontos = svg.querySelector('.pontos-topo');
  let ima = { ...POSICAO_INICIAL };
  let arrasto = null; // { modo: 'mover' | 'girar', dx, dy }
  let pedido = 0;
  let mexeu = false;

  const paraDesenho = (ev) => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const redesenhar = () => {
    pedido = 0;
    const c = caminhosDoTopo(ima);
    linhas.innerHTML = c.linhas;
    pontos.innerHTML = c.pontos;
  };

  const mudar = (novo) => {
    ima = limitarIma(novo);
    grupo.setAttribute('transform', transformacaoDoIma(ima));
    // um cálculo por quadro, no máximo
    if (!pedido) pedido = requestAnimationFrame(redesenhar);
    if (!mexeu) {
      mexeu = true;
      aoMexer();
    }
  };

  const aoPressionar = (ev) => {
    const p = paraDesenho(ev);
    if (!p) return;
    ev.preventDefault();
    if (ev.target.closest('.giro')) arrasto = { modo: 'girar' };
    else arrasto = { modo: 'mover', dx: ima.x - p.x, dy: ima.y - p.y };
    grupo.setPointerCapture?.(ev.pointerId);
    grupo.classList.add('arrastando');
  };

  const aoMover = (ev) => {
    if (!arrasto) return;
    const p = paraDesenho(ev);
    if (!p) return;
    if (arrasto.modo === 'girar') mudar({ ...ima, angulo: Math.atan2(p.y - ima.y, p.x - ima.x) });
    else mudar({ ...ima, x: p.x + arrasto.dx, y: p.y + arrasto.dy });
  };

  const aoSoltar = () => {
    arrasto = null;
    grupo.classList.remove('arrastando');
  };

  const aoTeclar = (ev) => {
    const passo = ev.shiftKey ? 20 : 6;
    const giro = Math.PI / 12;
    const acoes = {
      ArrowLeft: () => ({ ...ima, x: ima.x - passo }),
      ArrowRight: () => ({ ...ima, x: ima.x + passo }),
      ArrowUp: () => ({ ...ima, y: ima.y - passo }),
      ArrowDown: () => ({ ...ima, y: ima.y + passo }),
      q: () => ({ ...ima, angulo: ima.angulo - giro }),
      e: () => ({ ...ima, angulo: ima.angulo + giro }),
    };
    const acao = acoes[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
    if (!acao) return;
    ev.preventDefault();
    mudar(acao());
  };

  grupo.addEventListener('pointerdown', aoPressionar);
  grupo.addEventListener('pointermove', aoMover);
  grupo.addEventListener('pointerup', aoSoltar);
  grupo.addEventListener('pointercancel', aoSoltar);
  grupo.addEventListener('keydown', aoTeclar);
  return () => {
    if (pedido) cancelAnimationFrame(pedido);
  };
}

/**
 * Para a animação enquanto o topo não está na tela (economiza bateria).
 * Devolve uma função que desliga o observador.
 */
export function pausarForaDaTela(elemento) {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const obs = new IntersectionObserver(([e]) => elemento.classList.toggle('parado', !e.isIntersecting));
  obs.observe(elemento);
  return () => obs.disconnect();
}
