/**
 * Ilustração do topo da página inicial: um ímã em barra com as linhas de
 * campo dele, calculadas pelo próprio motor do simulador (as mesmas funções
 * que desenham as linhas no módulo Campo Magnético), e desenhadas uma única
 * vez em SVG.
 *
 * O movimento (pontinhos correndo ao longo das linhas, do N para o S) é só
 * uma animação CSS: leve no celular, parada quando o topo sai da tela e
 * desligada quando o sistema pede para reduzir o movimento.
 */
import { criarFonte, montarFontes } from '../modulos/campo-magnetico/fontes.js';
import { BARRA } from '../modulos/campo-magnetico/imas.js';
import { calcularLinhas } from '../modulos/campo-magnetico/linhas.js';

/** Tamanho do desenho (unidades do viewBox). */
export const CAIXA = { largura: 800, altura: 260 };
/** Centro do ímã no desenho e quantas unidades vale 1 metro. */
export const CENTRO = { x: 610, y: 130 };
export const ESCALA = 1400; // a barra de 8 cm fica com 112 unidades

/**
 * Linhas de campo do ímã em barra, em unidades do desenho, no sentido de B
 * (saem do N e entram no S). Ocupam a metade direita do desenho.
 */
export function linhasDoTopo() {
  const barra = criarFonte('barra', 0, 0, 0);
  const vista = {
    x0: (CAIXA.largura / 2 - CENTRO.x) / ESCALA,
    x1: (CAIXA.largura - CENTRO.x) / ESCALA,
    y0: -CENTRO.y / ESCALA,
    y1: (CAIXA.altura - CENTRO.y) / ESCALA,
  };
  return calcularLinhas([barra], montarFontes([barra]), vista, ESCALA).map((linha) =>
    linha.map((p) => ({ x: CENTRO.x + p.x * ESCALA, y: CENTRO.y + p.y * ESCALA })),
  );
}

const num = (v) => Math.round(v * 10) / 10;

/** "M x y L x y ..." de uma linha (um ponto a cada `pular`). */
export function caminhoSvg(pontos, pular = 2) {
  const usados = pontos.filter((_, i) => i % pular === 0 || i === pontos.length - 1);
  return usados.map((p, i) => `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`).join('');
}

let svgGuardado = null;

/** O SVG da ilustração (decorativo: escondido dos leitores de tela). */
export function svgDoTopo() {
  if (svgGuardado) return svgGuardado;
  const caminhos = linhasDoTopo().map((l) => caminhoSvg(l));
  const c = BARRA.comprimento * ESCALA;
  const a = BARRA.largura * ESCALA;
  const x0 = CENTRO.x - c / 2;
  const y0 = CENTRO.y - a / 2;
  svgGuardado = `<svg class="fundo-topo" viewBox="0 0 ${CAIXA.largura} ${CAIXA.altura}" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" focusable="false">
    <g class="linhas-topo">${caminhos.map((d) => `<path d="${d}"/>`).join('')}</g>
    <g class="pontos-topo">${caminhos.map((d, i) => `<path d="${d}" style="animation-delay:${-((i * 1.7) % 6).toFixed(1)}s"/>`).join('')}</g>
    <g class="ima-topo">
      <rect x="${x0}" y="${y0}" width="${c / 2}" height="${a}" fill="#1f4e8c"/>
      <rect x="${CENTRO.x}" y="${y0}" width="${c / 2}" height="${a}" fill="#c62828"/>
      <rect x="${x0}" y="${y0}" width="${c}" height="${a}" fill="none" stroke="#e6f1fb" stroke-opacity=".5"/>
      <text x="${x0 + c / 4}" y="${CENTRO.y}">S</text>
      <text x="${CENTRO.x + c / 4}" y="${CENTRO.y}">N</text>
    </g>
  </svg>`;
  return svgGuardado;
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
