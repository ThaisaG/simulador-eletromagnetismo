/**
 * Ilustrações dos cartões da página inicial, desenhadas em SVG (sem imagens
 * externas, funcionam offline). Ficam paradas e se animam quando o mouse
 * passa por cima, quando o cartão recebe o foco do teclado ou ao tocar
 * (classe "ativo"); as animações são só CSS (veja estilo.css).
 *
 * A física de cada uma:
 * - Campo Elétrico: as linhas saem da carga positiva e chegam à negativa.
 * - Campo Magnético: o polo norte da agulha (vermelho) aponta para o norte
 *   da Terra (para cima) e, quando o ímã se aproxima, gira para o polo sul
 *   do ímã.
 * - Indução: a lâmpada brilha mais quando o ímã passa mais rápido pela bobina
 *   (no meio do caminho) e apaga quando ele para (nas pontas).
 */

const N = '#c62828';
const S = '#1f4e8c';

/** Linhas de campo entre duas cargas (+ à esquerda, − à direita). */
function linhasEntreCargas() {
  const curvas = [-34, -18, 0, 18, 34]
    .map((h) => `<path class="linha-campo" d="M50 45 Q80 ${45 + h * 1.6} 110 45"/>`)
    .join('');
  // linhas que saem da + e da − para fora do desenho
  const fora = [
    'M44 40 Q24 26 6 20',
    'M44 50 Q24 64 6 70',
    'M154 20 Q136 26 116 40',
    'M154 70 Q136 64 116 50',
  ]
    .map((d) => `<path class="linha-campo" d="${d}"/>`)
    .join('');
  return curvas + fora;
}

const faisca = (x, y, giro) =>
  `<path class="faisca" d="M0 0 l4 -6 l-1 5 l5 -2 l-6 9 l1 -5 Z" transform="translate(${x} ${y}) rotate(${giro})"/>`;

const DESENHOS = {
  eletrico: {
    alt: 'Duas cargas elétricas, uma positiva e uma negativa, ligadas por linhas de campo, com pequenas faíscas.',
    svg: `
      <g class="linhas">${linhasEntreCargas()}</g>
      <circle cx="44" cy="45" r="11" fill="#e65100"/>
      <path d="M38 45h12M44 39v12" stroke="#fff" stroke-width="2.6"/>
      <circle cx="116" cy="45" r="11" fill="#f9a825"/>
      <path d="M110 45h12" stroke="#5d3a00" stroke-width="2.6"/>
      ${faisca(26, 24, -20)}${faisca(56, 66, 160)}${faisca(130, 22, 30)}${faisca(104, 70, 200)}`,
  },
  magnetico: {
    alt: 'Uma bússola e um ímã em barra: quando o ímã se aproxima, a agulha gira e aponta para o polo sul dele.',
    svg: `
      <g class="bussola">
        <circle cx="48" cy="45" r="27" fill="#fff" stroke="${S}" stroke-width="2.5"/>
        <text x="48" y="25" class="rosa">N</text>
        <g class="agulha">
          <path d="M48 45 L70 45 L48 40.5 Z" fill="${N}"/>
          <path d="M48 45 L26 45 L48 49.5 Z" fill="#8a8a8a"/>
          <circle cx="48" cy="45" r="2.6" fill="#333"/>
        </g>
      </g>
      <g class="ima">
        <rect x="104" y="35" width="24" height="20" fill="${S}"/>
        <rect x="128" y="35" width="24" height="20" fill="${N}"/>
        <text x="116" y="45" class="polo">S</text>
        <text x="140" y="45" class="polo">N</text>
      </g>`,
  },
  inducao: {
    alt: 'Um ímã entra e sai de uma bobina ligada a uma lâmpada, que acende enquanto o ímã se move.',
    svg: `
      <path class="fio" d="M74 58 V76 H140 V62 M110 58 V70 H134 V62" />
      <g class="lampada">
        <circle class="brilho" cx="137" cy="40" r="17"/>
        <circle cx="137" cy="42" r="10" fill="#fff" stroke="#2e7d32" stroke-width="2"/>
        <path d="M133 44 l2 -5 l2 5 l2 -5" fill="none" stroke="#2e7d32" stroke-width="1.4"/>
        <rect x="131" y="51" width="12" height="9" rx="1.5" fill="#6d7b6d"/>
      </g>
      <g class="ima">
        <rect x="14" y="38" width="20" height="14" fill="${S}"/>
        <rect x="34" y="38" width="20" height="14" fill="${N}"/>
      </g>
      <g class="bobina">
        ${[0, 1, 2, 3, 4, 5, 6]
          .map((k) => `<ellipse cx="${76 + k * 5.6}" cy="45" rx="4" ry="15"/>`)
          .join('')}
      </g>`,
  },
};

/** Temas (cores) e ilustrações disponíveis. */
export const TEMAS = Object.keys(DESENHOS);

/** Texto alternativo da ilustração de um tema. */
export const textoAlternativo = (tema) => DESENHOS[tema].alt;

/** SVG da ilustração do tema ('eletrico', 'magnetico' ou 'inducao'). */
export function ilustracao(tema) {
  const d = DESENHOS[tema];
  if (!d) throw new Error(`Ilustração desconhecida: ${tema}`);
  return `<svg class="ilustracao ilustracao-${tema}" viewBox="0 0 160 90" role="img" aria-label="${d.alt}" focusable="false"><title>${d.alt}</title>${d.svg}</svg>`;
}

/** Quanto (px) o cartão se aproxima do cursor, no máximo. */
export const ATRACAO_MAXIMA = 6;

/**
 * Deslocamento do cartão em direção ao cursor, "atraído como por um ímã":
 * proporcional à distância do cursor ao centro do cartão e limitado a
 * ATRACAO_MAXIMA. `dx`, `dy` em px a partir do centro; `largura`, `altura`
 * do cartão.
 */
export function atracao(dx, dy, largura, altura) {
  const fx = Math.max(-1, Math.min(1, dx / (largura / 2)));
  const fy = Math.max(-1, Math.min(1, dy / (altura / 2)));
  return { x: fx * ATRACAO_MAXIMA, y: fy * ATRACAO_MAXIMA * 0.6 };
}
