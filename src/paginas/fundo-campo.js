/**
 * Fundo do topo da página inicial: linhas de campo de um ímã em barra,
 * desenhadas uma única vez em SVG. O movimento (tracinhos correndo ao longo
 * das linhas, do N para o S) é só uma animação CSS, leve no celular, e
 * desaparece quando o sistema pede para reduzir o movimento.
 */

/** Tamanho do desenho (unidades do viewBox). */
export const CAIXA = { largura: 800, altura: 240 };
/** Centro do ímã e distância de cada polo ao centro. */
export const IMA = { x: 620, y: 120, meio: 46, comprimento: 120, altura: 30 };

/**
 * Traça as linhas de campo de dois polos (+ no N, à direita; − no S, à
 * esquerda), saindo do N e indo até o S ou até sair da caixa.
 * Devolve uma lista de linhas, cada uma uma lista de pontos { x, y }.
 */
export function linhasDoImaEmBarra({ quantas = 18, passo = 3, raioInicial = 6 } = {}) {
  const n = { x: IMA.x + IMA.meio, y: IMA.y };
  const s = { x: IMA.x - IMA.meio, y: IMA.y };
  const margem = 60;
  const campo = (x, y) => {
    const ax = x - n.x;
    const ay = y - n.y;
    const bx = x - s.x;
    const by = y - s.y;
    const ra = Math.hypot(ax, ay) ** 3;
    const rb = Math.hypot(bx, by) ** 3;
    return { x: ax / ra - bx / rb, y: ay / ra - by / rb };
  };
  const linhas = [];
  for (let k = 0; k < quantas; k++) {
    // ângulos em volta do N, sem a direção que entra no ímã (para a esquerda)
    const ang = -Math.PI * 0.82 + (k * (Math.PI * 1.64)) / (quantas - 1);
    let x = n.x + raioInicial * Math.cos(ang);
    let y = n.y + raioInicial * Math.sin(ang);
    const pontos = [{ x, y }];
    for (let i = 0; i < 4000; i++) {
      const b = campo(x, y);
      const m = Math.hypot(b.x, b.y);
      if (!(m > 0)) break;
      x += (passo * b.x) / m;
      y += (passo * b.y) / m;
      if (i % 2 === 1) pontos.push({ x, y });
      if (Math.hypot(x - s.x, y - s.y) < raioInicial) break;
      if (x < -margem || x > CAIXA.largura + margem || y < -margem || y > CAIXA.altura + margem) break;
    }
    pontos.push({ x, y });
    linhas.push(pontos);
  }
  return linhas;
}

const num = (v) => Math.round(v * 10) / 10;

/** "M x y L x y ..." de uma linha. */
export function caminhoSvg(pontos) {
  return pontos.map((p, i) => `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`).join('');
}

/** O SVG inteiro do fundo (decorativo: escondido dos leitores de tela). */
export function svgDoFundo() {
  const caminhos = linhasDoImaEmBarra()
    .map((l, i) => `<path d="${caminhoSvg(l)}" style="animation-delay:${-(i % 5) * 0.7}s"/>`)
    .join('');
  const { x, y, comprimento, altura } = IMA;
  const x0 = x - comprimento / 2;
  return `<svg class="fundo-campo" viewBox="0 0 ${CAIXA.largura} ${CAIXA.altura}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
    <g class="linhas-fundo">${caminhos}</g>
    <g class="ima-fundo">
      <rect x="${x0}" y="${y - altura / 2}" width="${comprimento / 2}" height="${altura}" fill="#1f4e8c"/>
      <rect x="${x}" y="${y - altura / 2}" width="${comprimento / 2}" height="${altura}" fill="#c62828"/>
      <text x="${x0 + comprimento / 4}" y="${y + 6}">S</text>
      <text x="${x + comprimento / 4}" y="${y + 6}">N</text>
    </g>
  </svg>`;
}
