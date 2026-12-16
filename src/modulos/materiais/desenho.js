/**
 * Desenho (Canvas 2D) da cena "Materiais no campo magnético".
 *
 * Uma "vista" leva coordenadas do mundo (m, y para baixo) para a tela:
 *   { x0, y0, escala, ox, oy } → px = ox + (x − x0)·escala.
 */
import {
  CLIPE,
  COMPRIMENTO_FIO,
  CURIE_FERRO,
  ELETROIMA,
  GRADE_NEODIMIO,
  IMA_DISCO,
  IMA_NEODIMIO,
  MATERIAIS,
  PLACA,
  RAIO_AMOSTRA,
  comportamento,
} from './fisica.js';
import { CORES } from '../campo-magnetico/desenho.js';

export const COR_FORCA = '#7b1fa2';

export const paraTela = (v, x, y) => ({ x: v.ox + (x - v.x0) * v.escala, y: v.oy + (y - v.y0) * v.escala });

/** Nome curto da amostra, para a etiqueta. */
export function nomeDaAmostra(a) {
  const mat = MATERIAIS[a.material];
  if (mat.classe === 'ferro') {
    let base = mat.nome;
    if (a.material === 'ferro') base = a.tipoFerro === 'aco' ? 'Aço' : 'Ferro doce';
    if (a.material === 'neodimio' && !a.imantado) base = 'Neodímio desmagnetizado';
    return a.temperaturaFerro !== mat.temperatura.padrao ? `${base} (${Math.round(a.temperaturaFerro)} °C)` : base;
  }
  if (a.material === 'supercondutor') return `Supercondutor (${Math.round(a.temperaturaSuper)} K)`;
  return MATERIAIS[a.material].nome;
}

function seta(ctx, x0, y0, x1, y1, cor, largura = 2, ponta = 7) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = largura;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(ang) * ponta * 0.7, y1 - Math.sin(ang) * ponta * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ponta * Math.cos(ang - 0.45), y1 - ponta * Math.sin(ang - 0.45));
  ctx.lineTo(x1 - ponta * Math.cos(ang + 0.45), y1 - ponta * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function texto(ctx, t, x, y, { cor = CORES.texto, tamanho = 12, peso = '600', alinhar = 'center', base = 'middle', contorno = true } = {}) {
  ctx.save();
  ctx.font = `${peso} ${tamanho}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = alinhar;
  ctx.textBaseline = base;
  if (contorno) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(251, 248, 241, 0.92)';
    ctx.strokeText(t, x, y);
  }
  ctx.fillStyle = cor;
  ctx.fillText(t, x, y);
  ctx.restore();
}

/** Eletroímã: núcleo de ferro, bobina de cobre e polos N (direita) e S. */
export function desenharEletroima(ctx, v, corrente) {
  const { comprimento, altura, bobina } = ELETROIMA;
  const s = v.escala;
  const a = paraTela(v, -comprimento, -altura / 2);
  const L = comprimento * s;
  const H = altura * s;
  const ligado = corrente > 0;
  ctx.save();
  // núcleo
  const g = ctx.createLinearGradient(0, a.y, 0, a.y + H);
  g.addColorStop(0, '#9aa3aa');
  g.addColorStop(0.5, '#cfd5da');
  g.addColorStop(1, '#88919a');
  ctx.fillStyle = g;
  ctx.fillRect(a.x, a.y, L, H);
  const faixa = 0.008 * s;
  ctx.globalAlpha = ligado ? 1 : 0.35;
  ctx.fillStyle = CORES.norte;
  ctx.fillRect(a.x + L - faixa, a.y, faixa, H);
  ctx.fillStyle = CORES.sul;
  ctx.fillRect(a.x, a.y, faixa, H);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(a.x, a.y, L, H);
  // bobina
  const b0 = paraTela(v, bobina.x0, -bobina.altura / 2);
  const bw = (bobina.x1 - bobina.x0) * s;
  const bh = bobina.altura * s;
  const gb = ctx.createLinearGradient(0, b0.y, 0, b0.y + bh);
  gb.addColorStop(0, '#b0602a');
  gb.addColorStop(0.5, '#e0904f');
  gb.addColorStop(1, '#9c5322');
  ctx.fillStyle = gb;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(b0.x, b0.y, bw, bh, 4);
  else ctx.rect(b0.x, b0.y, bw, bh);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80, 35, 10, 0.55)';
  const espiras = Math.max(6, Math.round(bw / 5));
  for (let i = 1; i < espiras; i++) {
    const x = b0.x + (bw * i) / espiras;
    ctx.beginPath();
    ctx.moveTo(x, b0.y + 1);
    ctx.lineTo(x - 2, b0.y + bh - 1);
    ctx.stroke();
  }
  // letras
  const t = Math.max(10, Math.min(16, H * 0.5));
  texto(ctx, 'N', a.x + L - faixa / 2, a.y + H / 2, { cor: '#fff', tamanho: t, peso: '800', contorno: false });
  texto(ctx, 'S', a.x + faixa / 2, a.y + H / 2, { cor: '#fff', tamanho: t, peso: '800', contorno: false });
  ctx.restore();
}

/** Cor da amostra (o ferro fica em brasa quando muito quente). */
function corDaAmostra(a) {
  if (MATERIAIS[a.material].classe === 'ferro') {
    const t = a.temperaturaFerro;
    if (t > 500) {
      const f = Math.min(1, (t - 500) / 450);
      const r = Math.round(105 + f * 140);
      const gg = Math.round(115 - f * 30 + (t > 850 ? 60 : 0));
      const bb = Math.round(123 - f * 100);
      return `rgb(${r},${gg},${bb})`;
    }
    if (a.material === 'ferro' && a.tipoFerro === 'aco') return '#4c5862';
    return MATERIAIS[a.material].cor;
  }
  return MATERIAIS[a.material].cor;
}

/** Quanto a amostra brilha em brasa (0 a 1): de uns 500 °C em diante. */
export function brilhoDeBrasa(a) {
  if (MATERIAIS[a.material].classe !== 'ferro') return 0;
  return Math.max(0, Math.min(1, (a.temperaturaFerro - 500) / 600));
}

/** Esfera de material, com brilho. */
export function desenharEsfera(ctx, c, r, a, { selecionada = false } = {}) {
  ctx.save();
  if (selecionada) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(179, 84, 30, 0.12)';
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const cor = corDaAmostra(a);
  const brasa = brilhoDeBrasa(a);
  if (brasa > 0) {
    // metal incandescente: um halo vermelho-alaranjado em volta
    const h = ctx.createRadialGradient(c.x, c.y, r * 0.8, c.x, c.y, r * (1.6 + brasa));
    h.addColorStop(0, `rgba(255, ${Math.round(120 + 100 * brasa)}, 40, ${0.55 * brasa + 0.15})`);
    h.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = h;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * (1.6 + brasa), 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.4, r * 0.1, c.x, c.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, cor);
  g.addColorStop(1, cor);
  ctx.globalAlpha = a.material === 'agua' ? 0.85 : 1;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // frio: névoa do nitrogênio líquido
  const gelado = MATERIAIS[a.material].classe === 'ferro' && a.temperaturaFerro <= -150;
  if ((a.material === 'supercondutor' && a.temperaturaSuper <= 80) || gelado) {
    ctx.strokeStyle = 'rgba(200, 230, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------- bancada

/**
 * Medidas da bancada (m), no referencial do ímã (face N em x = 0, eixo do
 * ímã em y = 0): tampo da mesa, distância da haste do suporte ao ponto de
 * apoio do fio, altura do braço e do topo da haste.
 */
export const BANCADA = {
  mesa: 0.04,
  haste: 0.05,
  braco: -COMPRIMENTO_FIO - 0.005,
  topo: -COMPRIMENTO_FIO - 0.014,
  /** Pedestal do clipe: distância do apoio do fio ao centro do clipe. */
  clipe: RAIO_AMOSTRA + 0.005 + CLIPE.raio,
};

/** Retângulo com cantos arredondados (com reserva para navegadores antigos). */
function retanguloRedondo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Tampo de madeira da mesa, de lado a lado da vista. */
export function desenharMesa(ctx, v) {
  const c = v.caixa;
  const y = paraTela(v, 0, BANCADA.mesa).y;
  const e = Math.max(8, 0.008 * v.escala);
  ctx.save();
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(c.x, y + e, c.w, Math.max(0, c.y + c.h - y - e));
  const g = ctx.createLinearGradient(0, y, 0, y + e);
  g.addColorStop(0, '#c49a6c');
  g.addColorStop(1, '#9c7448');
  ctx.fillStyle = g;
  ctx.fillRect(c.x, y, c.w, e);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(c.x, y + e, c.w, 2);
  ctx.restore();
}

/** Bloco de madeira (apoio do ímã) entre `yTopo` e a mesa. */
function blocoDeMadeira(ctx, v, x0, x1, yTopo) {
  const a = paraTela(v, x0, yTopo);
  const b = paraTela(v, x1, BANCADA.mesa);
  ctx.save();
  ctx.fillStyle = '#b98b5b';
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.strokeStyle = 'rgba(70, 40, 15, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(a.x + 0.5, a.y + 0.5, b.x - a.x - 1, b.y - a.y - 1);
  ctx.restore();
}

/** Apoios de madeira do eletroímã. */
export function desenharApoioEletroima(ctx, v) {
  const { comprimento, altura, bobina } = ELETROIMA;
  blocoDeMadeira(ctx, v, -comprimento, -comprimento + 0.008, altura / 2);
  blocoDeMadeira(ctx, v, bobina.x0 + 0.004, bobina.x1 - 0.004, bobina.altura / 2);
  blocoDeMadeira(ctx, v, -0.01, -0.002, altura / 2);
}

/**
 * Ímã de neodímio em bloco (de lado), sobre um carrinho de madeira: metade
 * vermelha (N, face da direita, em x = 0) e metade azul (S).
 */
export function desenharNeodimio(ctx, v) {
  const { comprimento, altura } = IMA_NEODIMIO;
  blocoDeMadeira(ctx, v, -comprimento - 0.002, 0.0, altura / 2);
  const a = paraTela(v, -comprimento, -altura / 2);
  const w = comprimento * v.escala;
  const h = altura * v.escala;
  ctx.save();
  ctx.fillStyle = CORES.sul;
  ctx.fillRect(a.x, a.y, w / 2, h);
  ctx.fillStyle = CORES.norte;
  ctx.fillRect(a.x + w / 2, a.y, w / 2, h);
  // brilho metálico (o ímã é niquelado)
  const g = ctx.createLinearGradient(0, a.y, 0, a.y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(a.x, a.y, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(a.x + 0.5, a.y + 0.5, w - 1, h - 1);
  const t = Math.max(10, Math.min(20, h * 0.5));
  texto(ctx, 'S', a.x + w / 4, a.y + h / 2, { cor: '#fff', tamanho: t, peso: '800', contorno: false });
  texto(ctx, 'N', a.x + (3 * w) / 4, a.y + h / 2, { cor: '#fff', tamanho: t, peso: '800', contorno: false });
  ctx.restore();
}

/** Suporte de laboratório: base, haste vertical, braço e o gancho do fio em (px, −L). */
export function desenharSuporte(ctx, v, px) {
  const xh = px + BANCADA.haste;
  const s = v.escala;
  const base = paraTela(v, xh, BANCADA.mesa);
  const topo = paraTela(v, xh, BANCADA.topo);
  const braco = paraTela(v, px - 0.004, BANCADA.braco);
  const gancho = paraTela(v, px, -COMPRIMENTO_FIO);
  const lh = Math.max(3, 0.003 * s);
  ctx.save();
  // base
  ctx.fillStyle = '#3f474e';
  const bw = Math.max(24, 0.03 * s);
  const bh = Math.max(4, 0.004 * s);
  retanguloRedondo(ctx, base.x - bw / 2, base.y - bh, bw, bh, 2);
  ctx.fill();
  // haste
  const gh = ctx.createLinearGradient(base.x - lh, 0, base.x + lh, 0);
  gh.addColorStop(0, '#8a939b');
  gh.addColorStop(0.5, '#e3e7ea');
  gh.addColorStop(1, '#7d868e');
  ctx.fillStyle = gh;
  ctx.fillRect(base.x - lh / 2, topo.y, lh, base.y - bh - topo.y);
  // braço
  const ab = Math.max(3, 0.0025 * s);
  ctx.fillStyle = '#9aa3aa';
  ctx.fillRect(braco.x, braco.y - ab / 2, base.x - braco.x, ab);
  // garra (mufa) na haste
  ctx.fillStyle = '#37474f';
  const m = Math.max(7, 0.007 * s);
  retanguloRedondo(ctx, base.x - m / 2, braco.y - m / 2, m, m, 2);
  ctx.fill();
  // gancho
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gancho.x, braco.y);
  ctx.lineTo(gancho.x, gancho.y);
  ctx.stroke();
  ctx.fillStyle = '#5d4630';
  ctx.beginPath();
  ctx.arc(gancho.x, gancho.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Linha tracejada vertical (posição do fio sem campo) e o ângulo do desvio,
 * escrito ao lado dela, do lado oposto ao do desvio.
 */
export function desenharReferencia(ctx, v, a, textoAngulo) {
  const g = paraTela(v, a.px, -COMPRIMENTO_FIO);
  const fim = paraTela(v, a.px, RAIO_AMOSTRA + 0.004);
  const R = Math.max(26, 0.035 * v.escala);
  ctx.save();
  ctx.strokeStyle = 'rgba(60, 60, 60, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(g.x, g.y);
  ctx.lineTo(fim.x, fim.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // arco entre a vertical (para baixo, π/2) e o fio (π/2 − θ)
  if (Math.abs(a.theta) > 0.004) {
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(g.x, g.y, R, Math.min(Math.PI / 2, Math.PI / 2 - a.theta), Math.max(Math.PI / 2, Math.PI / 2 - a.theta));
    ctx.stroke();
  }
  ctx.restore();
  const ladoTexto = a.theta > 0.004 ? -1 : 1;
  texto(ctx, textoAngulo, g.x + ladoTexto * 8, g.y + R + 14, {
    tamanho: Math.max(12, Math.min(16, 0.0045 * v.escala)),
    peso: '800',
    cor: '#4e342e',
    alinhar: ladoTexto > 0 ? 'left' : 'right',
  });
}

/** Fio do gancho à amostra, a esfera e o nome embaixo. Devolve o centro (px). */
export function desenharPendulo(ctx, v, a, pos, { selecionada = false, nome = true, minX = -Infinity, nomeAEsquerda = false } = {}) {
  const gancho = paraTela(v, a.px, -COMPRIMENTO_FIO);
  const c = paraTela(v, pos.x, pos.y);
  const r = RAIO_AMOSTRA * v.escala;
  ctx.save();
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(gancho.x, gancho.y);
  ctx.lineTo(c.x, c.y);
  ctx.stroke();
  ctx.restore();
  desenharEsfera(ctx, c, r, a, { selecionada });
  if (nome) {
    // o nome não entra no ímã (fica à direita da face) nem embaixo do maçarico
    const t = nomeDaAmostra(a);
    const tam = Math.max(11, Math.min(14, r * 0.55));
    ctx.save();
    ctx.font = `600 ${tam}px Nunito, system-ui, sans-serif`;
    const w = ctx.measureText(t).width;
    ctx.restore();
    const x = nomeAEsquerda ? c.x - r * 0.4 - w / 2 : Math.max(c.x, minX + w / 2);
    texto(ctx, t, x, c.y + r + 12, { tamanho: tam });
  }
  return c;
}

/** Cores e textos do selo do resultado. */
export const SELOS = {
  atraida: { texto: 'ATRAÍDA', cor: '#1565c0' },
  repelida: { texto: 'REPELIDA', cor: '#e65100' },
  nada: { texto: 'QUASE NADA', cor: '#757575' },
};

/**
 * Selo grande com o resultado. (x, y): ponto de referência (centro
 * vertical); `alinhar`: 'left', 'center' ou 'right'. Devolve a caixa.
 */
export function desenharSelo(ctx, x, y, tipo, tamanho = 20, alinhar = 'center') {
  const { texto: t, cor } = SELOS[tipo];
  ctx.save();
  ctx.font = `800 ${tamanho}px Nunito, system-ui, sans-serif`;
  const w = ctx.measureText(t).width + tamanho * 1.1;
  const h = tamanho * 1.7;
  const x0 = alinhar === 'left' ? x : alinhar === 'right' ? x - w : x - w / 2;
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = cor;
  retanguloRedondo(ctx, x0, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t, x0 + w / 2, y + 1);
  ctx.restore();
  return { x: x0, y: y - h / 2, w, h };
}

/**
 * Seta da força ao lado da amostra (acima dela, saindo do centro), com o
 * valor. A ponta não passa de `limiteEsq` (a face do ímã): a seta nunca
 * fica em cima do ímã. O comprimento cresce com o logaritmo da força.
 */
export function desenharForcaAoLado(ctx, c, r, F, limiteEsq, rotulo, tamanho = 13) {
  const f = Math.hypot(F.x, F.y);
  if (!(f > 1e-12)) return;
  const ux = F.x / f;
  const uy = F.y / f;
  const o = { x: c.x, y: c.y - r - 14 };
  let L = Math.max(18, Math.min(90, 18 + 12 * Math.log10(f / 1e-6)));
  if (ux < -1e-6 && o.x + ux * L < limiteEsq) L = Math.max(12, (o.x - limiteEsq) / -ux);
  const tip = { x: o.x + ux * L, y: o.y + uy * L };
  seta(ctx, o.x, o.y, tip.x, tip.y, COR_FORCA, 3, 9);
  if (rotulo) {
    texto(ctx, rotulo, Math.max((o.x + tip.x) / 2, limiteEsq + tamanho * rotulo.length * 0.28), Math.min(o.y, tip.y) - 11, { cor: COR_FORCA, tamanho, peso: '800' });
  }
}

/**
 * Termômetro (px): tubo de `yTopo` a `yBase` (centro do bulbo), coluna
 * vermelha até a fração `frac` (0 a 1) e a leitura em cima.
 */
export function desenharTermometro(ctx, x, yTopo, yBase, frac, leitura) {
  const lw = 8;
  const rb = 8;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#78909c';
  ctx.lineWidth = 1.5;
  retanguloRedondo(ctx, x - lw / 2, yTopo, lw, yBase - yTopo, lw / 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, yBase, rb, 0, Math.PI * 2);
  ctx.fillStyle = '#d32f2f';
  ctx.fill();
  ctx.stroke();
  const topoColuna = yBase - (yBase - yTopo - 4) * Math.max(0.03, Math.min(1, frac));
  ctx.fillStyle = '#d32f2f';
  ctx.fillRect(x - 2, topoColuna, 4, yBase - topoColuna);
  // marcas
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const y = yTopo + ((yBase - rb - yTopo) * i) / 6;
    ctx.beginPath();
    ctx.moveTo(x + lw / 2, y);
    ctx.lineTo(x + lw / 2 + 4, y);
    ctx.stroke();
  }
  ctx.restore();
  texto(ctx, leitura, x, yTopo - 10, { tamanho: 13, peso: '800', cor: '#b71c1c' });
}

/** Maçarico apontado para a amostra (centro c, raio r), com a chama tremulando. */
export function desenharMacarico(ctx, c, r, tempo) {
  const ang = Math.PI * 0.62; // vem de baixo, um pouco da direita
  const ux = Math.cos(ang);
  const uy = -Math.sin(ang);
  const bico = { x: c.x - ux * (r + 26), y: c.y - uy * (r + 26) };
  const cabo = { x: bico.x - ux * 34, y: bico.y - uy * 34 };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#455a64';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cabo.x, cabo.y);
  ctx.lineTo(bico.x - ux * 8, bico.y - uy * 8);
  ctx.stroke();
  ctx.strokeStyle = '#b0bec5';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bico.x - ux * 10, bico.y - uy * 10);
  ctx.lineTo(bico.x, bico.y);
  ctx.stroke();
  // chama: azul por dentro, laranja por fora
  const tremor = 1 + 0.12 * Math.sin(tempo * 23) + 0.06 * Math.sin(tempo * 37);
  const L = (r + 18) * tremor;
  const px = -uy;
  const py = ux;
  for (const [cor, larg, comp] of [
    ['rgba(255, 152, 0, 0.75)', 7, 1],
    ['rgba(66, 165, 245, 0.9)', 3.5, 0.55],
  ]) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.moveTo(bico.x + px * larg, bico.y + py * larg);
    ctx.quadraticCurveTo(bico.x + ux * L * comp * 0.6 + px * larg, bico.y + uy * L * comp * 0.6 + py * larg, bico.x + ux * L * comp, bico.y + uy * L * comp);
    ctx.quadraticCurveTo(bico.x + ux * L * comp * 0.6 - px * larg, bico.y + uy * L * comp * 0.6 - py * larg, bico.x - px * larg, bico.y - py * larg);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Pedestal de cortiça do clipe, com o topo em `yTopo` (m). */
export function desenharPedestal(ctx, v, x, yTopo) {
  const lado = 0.0025;
  blocoDeMadeira(ctx, v, x - lado, x + lado, yTopo);
}

/** Clipe de papel (px), centrado em `p`, deitado. */
export function desenharClipe(ctx, p, escala) {
  const w = Math.max(16, 0.009 * escala);
  const h = Math.max(6, 0.0032 * escala);
  ctx.save();
  ctx.strokeStyle = '#78909c';
  ctx.lineWidth = Math.max(1.6, h * 0.22);
  ctx.lineJoin = 'round';
  const x0 = p.x - w / 2;
  const y0 = p.y - h / 2;
  // a volta de fora e a de dentro do arame
  retanguloRedondo(ctx, x0, y0, w, h, h / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.82, y0 + h * 0.28);
  ctx.lineTo(x0 + h * 0.5, y0 + h * 0.28);
  ctx.arc(x0 + h * 0.5, p.y, h * 0.22, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x0 + w * 0.7, y0 + h * 0.72);
  ctx.stroke();
  ctx.restore();
}

/**
 * Caixa de aviso com o texto quebrado em linhas, centrada em x, com o topo
 * em y. Devolve a altura.
 */
export function desenharAviso(ctx, t, x, y, maxW, { cor = '#bf360c', fundo = 'rgba(255, 243, 224, 0.97)', tamanho = 14 } = {}) {
  ctx.save();
  ctx.font = `700 ${tamanho}px Nunito, system-ui, sans-serif`;
  const palavras = t.split(' ');
  const linhas = [];
  let atual = '';
  for (const p of palavras) {
    const teste = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(teste).width > maxW - 20 && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = teste;
  }
  if (atual) linhas.push(atual);
  const w = Math.min(maxW, Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 20);
  const lh = tamanho * 1.3;
  const h = linhas.length * lh + 12;
  ctx.fillStyle = fundo;
  ctx.strokeStyle = cor;
  ctx.lineWidth = 2;
  retanguloRedondo(ctx, x - w / 2, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = cor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  linhas.forEach((l, i) => ctx.fillText(l, x, y + 6 + i * lh + 1));
  ctx.restore();
  return h;
}

/**
 * Seta da força magnética (no centro da amostra). O comprimento cresce com
 * o logaritmo da força, para que forças muito diferentes apareçam todas.
 */
export function desenharForca(ctx, c, F, rotulo) {
  const f = Math.hypot(F.x, F.y);
  if (!(f > 1e-9)) return;
  const L = Math.max(14, Math.min(80, 16 + 11 * Math.log10(f / 1e-6)));
  const ux = F.x / f;
  const uy = F.y / f;
  seta(ctx, c.x, c.y, c.x + ux * L, c.y + uy * L, COR_FORCA, 3, 9);
  if (rotulo) {
    texto(ctx, rotulo, c.x + ux * (L + 6), c.y + uy * (L + 6) - 12, {
      cor: COR_FORCA,
      tamanho: 12,
      alinhar: ux < -0.3 ? 'right' : ux > 0.3 ? 'left' : 'center',
    });
  }
}

// ------------------------------------------------------ "Ver por dentro"

/** Gerador simples de números ao acaso, com semente (mesmo desenho sempre). */
function aleatorio(semente) {
  let s = (semente * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const misturarAngulo = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;

/** Posição da lupa "por dentro" ao lado da amostra, dentro do retângulo `caixa`. */
export function posicaoLupa(c, rAmostra, R, caixa) {
  let x = c.x + rAmostra + R + 10;
  let y = c.y - rAmostra - R - 4;
  if (x + R > caixa.x + caixa.w - 4) x = c.x - rAmostra - R - 10;
  x = Math.max(caixa.x + R + 4, Math.min(caixa.x + caixa.w - R - 4, x));
  y = Math.max(caixa.y + R + 18, Math.min(caixa.y + caixa.h - R - 4, y));
  return { x, y };
}

/**
 * Lupa com o interior da amostra: setinhas dos momentos magnéticos dos
 * átomos (para, dia, supercondutor) ou dos domínios (ferro).
 * `info`: { b: {bx, by}, fracao (0–1, domínios alinhados), parcela (fração
 * de átomos alinhados, para), tempo (s), amplitude (0–1, dia) }
 */
export function desenharLupa(ctx, centro, R, a, ligacao, info) {
  const { classe } = comportamento(a);
  const angB = Math.atan2(info.b.by, info.b.bx);
  const temB = Math.hypot(info.b.bx, info.b.by) > 1e-6;
  const rnd = aleatorio(a.id * 31 + 7);
  ctx.save();
  // ligação com a amostra
  ctx.strokeStyle = 'rgba(60,60,60,0.5)';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(ligacao.x, ligacao.y);
  ctx.lineTo(centro.x, centro.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(centro.x, centro.y, R, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf7';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6d4c41';
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const cor = '#1f4e8c';
  if (classe === 'ferro') {
    // domínios: uma grade de regiões, cada uma com a sua seta
    const n = 3;
    const lado = (2 * R) / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = centro.x - R + (i + 0.5) * lado;
        const y = centro.y - R + (j + 0.5) * lado;
        const base = rnd() * Math.PI * 2;
        const ang = temB || info.fracao > 0 ? misturarAngulo(base, info.angulo ?? angB, info.fracao) : base;
        ctx.strokeStyle = 'rgba(109, 76, 65, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - lado / 2, y - lado / 2, lado, lado);
        const l = lado * 0.36;
        seta(ctx, x - Math.cos(ang) * l, y - Math.sin(ang) * l, x + Math.cos(ang) * l, y + Math.sin(ang) * l, '#b71c1c', 2.5, 7);
      }
    }
  } else if (classe === 'para') {
    // átomos-ímãs agitados (agitação térmica); só uma parte se alinha com B
    const n = 4;
    const passo = (2 * R) / n;
    let k = 0;
    const alinhados = Math.round(info.parcela * n * n);
    const ordem = [...Array(n * n).keys()].sort(() => rnd() - 0.5);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = centro.x - R + (i + 0.5) * passo;
        const y = centro.y - R + (j + 0.5) * passo;
        const base = rnd() * Math.PI * 2;
        const tremor = 0.5 * Math.sin(info.tempo * (3 + (k % 5)) + k);
        const alinhado = temB && ordem.indexOf(k) < alinhados;
        const ang = alinhado ? angB + tremor * 0.3 : base + tremor;
        const l = passo * 0.3;
        seta(ctx, x - Math.cos(ang) * l, y - Math.sin(ang) * l, x + Math.cos(ang) * l, y + Math.sin(ang) * l, alinhado ? '#b71c1c' : cor, 1.8, 5);
        k++;
      }
    }
  } else if (classe === 'dia' || classe === 'super' || classe === 'normal') {
    const forte = classe === 'super';
    const n = 4;
    const passo = (2 * R) / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = centro.x - R + (i + 0.5) * passo;
        const y = centro.y - R + (j + 0.5) * passo;
        // órbita do elétron (o átomo, sozinho, não é um ímã)
        ctx.strokeStyle = 'rgba(31, 78, 140, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, passo * 0.32, passo * 0.14, 0.5, 0, Math.PI * 2);
        ctx.stroke();
        const amp = classe === 'normal' ? 0 : forte ? 1 : info.amplitude;
        if (temB && amp > 0.02) {
          // momento induzido: contra o campo aplicado
          const l = passo * 0.34 * Math.max(0.25, amp);
          const ang = angB + Math.PI;
          seta(ctx, x - Math.cos(ang) * l, y - Math.sin(ang) * l, x + Math.cos(ang) * l, y + Math.sin(ang) * l, '#2e7d32', 2, 6);
        } else {
          ctx.fillStyle = cor;
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (forte) {
      // correntes na superfície que expulsam o campo
      ctx.strokeStyle = '#7b1fa2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(centro.x, centro.y, R - 6, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const t = (k * Math.PI) / 2 + info.tempo * 0.8;
        const x = centro.x + (R - 6) * Math.cos(t);
        const y = centro.y + (R - 6) * Math.sin(t);
        seta(ctx, x, y, x - 8 * Math.sin(t), y + 8 * Math.cos(t), '#7b1fa2', 2, 6);
      }
      texto(ctx, 'B = 0', centro.x, centro.y, { cor: '#7b1fa2', tamanho: 13, peso: '800' });
    }
  }
  ctx.restore();
  texto(ctx, 'Por dentro', centro.x, centro.y - R - 9, { tamanho: 11, cor: '#6d4c41' });
  ctx.restore();
}

// --------------------------------------------------------- outras cenas

/** Ímã em disco (de lado), com o Norte em cima. */
export function desenharImaDisco(ctx, v) {
  const { raio, espessura } = IMA_DISCO;
  const a = paraTela(v, -raio, 0);
  const w = 2 * raio * v.escala;
  const h = espessura * v.escala;
  ctx.save();
  ctx.fillStyle = CORES.norte;
  ctx.fillRect(a.x, a.y, w, h / 2);
  ctx.fillStyle = CORES.sul;
  ctx.fillRect(a.x, a.y + h / 2, w, h / 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.strokeRect(a.x, a.y, w, h);
  const t = Math.max(10, Math.min(15, h * 0.4));
  texto(ctx, 'N', a.x + w / 2, a.y + h / 4, { cor: '#fff', tamanho: t, peso: '800', contorno: false });
  texto(ctx, 'S', a.x + w / 2, a.y + (3 * h) / 4, { cor: '#fff', tamanho: t, peso: '800', contorno: false });
  texto(ctx, 'Ímã de neodímio', a.x + w / 2, a.y + h + 12, { tamanho: 12 });
  ctx.restore();
}

/** Grade de cubos de neodímio (de lado), com polos alternados. */
export function desenharGradeNeodimio(ctx, v) {
  const { lado, cubos } = GRADE_NEODIMIO;
  const s = v.escala;
  const x0 = (-cubos * lado) / 2;
  ctx.save();
  for (let i = 0; i < cubos; i++) {
    const p = paraTela(v, x0 + i * lado, 0);
    const norte = i % 2 === 0;
    ctx.fillStyle = '#b8bec4';
    ctx.fillRect(p.x, p.y, lado * s, lado * s);
    ctx.fillStyle = norte ? CORES.norte : CORES.sul;
    ctx.fillRect(p.x, p.y, lado * s, Math.max(3, lado * s * 0.3));
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.strokeRect(p.x, p.y, lado * s, lado * s);
    if (lado * s >= 16) {
      texto(ctx, norte ? 'N' : 'S', p.x + (lado * s) / 2, p.y + (lado * s) * 0.65, { tamanho: Math.min(14, lado * s * 0.45), peso: '800' });
    }
  }
  const fim = paraTela(v, -x0, lado);
  texto(ctx, 'Grade de ímãs de neodímio (polos alternados)', (paraTela(v, x0, 0).x + fim.x) / 2, fim.y + 12, { tamanho: 12 });
  ctx.restore();
}

/**
 * Placa fina sobre a grade. `z`: altura (m) da face de baixo; no desenho,
 * a altura é ampliada `exagero` vezes.
 */
export function desenharPlaca(ctx, v, material, z, exagero, selecionada) {
  const { espessura, largura } = PLACA;
  const s = v.escala;
  const yBase = paraTela(v, 0, 0).y - z * exagero * s;
  const h = Math.max(4, espessura * s * 2);
  const a = paraTela(v, -largura / 2, 0);
  ctx.save();
  if (selecionada) {
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x - 5, yBase - h - 5, largura * s + 10, h + 10);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = MATERIAIS[material].cor;
  ctx.fillRect(a.x, yBase - h, largura * s, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.strokeRect(a.x, yBase - h, largura * s, h);
  ctx.restore();
  return { x: a.x, y: yBase - h, w: largura * s, h };
}

/** Sonda do gaussímetro (ponta em `p`) com a leitura. */
export function desenharGaussimetro(ctx, p, linhas, selecionada) {
  const dx = Math.SQRT1_2;
  const haste = 38;
  const cabo = 30;
  ctx.save();
  if (selecionada) {
    ctx.strokeStyle = CORES.selecao;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#9e9e9e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + dx * haste, p.y - dx * haste);
  ctx.stroke();
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(p.x + dx * haste, p.y - dx * haste);
  ctx.lineTo(p.x + dx * (haste + cabo), p.y - dx * (haste + cabo));
  ctx.stroke();
  ctx.fillStyle = '#ff7043';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // leitura
  const fim = { x: p.x + dx * (haste + cabo) + 8, y: p.y - dx * (haste + cabo) - 6 };
  ctx.font = '600 12px Nunito, system-ui, sans-serif';
  const w = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 14;
  const h = 8 + 16 * linhas.length;
  let x = fim.x;
  let y = fim.y - h;
  const W = ctx.canvas.width / (ctx.getTransform().a || 1);
  if (x + w > W - 4) x = p.x - dx * 20 - w;
  if (y < 4) y = 4;
  ctx.fillStyle = 'rgba(232, 245, 233, 0.97)';
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 6);
  else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b3b1d';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  linhas.forEach((l, i) => ctx.fillText(l, x + 7, y + 5 + 16 * i));
  ctx.restore();
}

export { texto as desenharTexto, seta as desenharSeta };
export const TEMPERATURA_CURIE_TEXTO = `${CURIE_FERRO} °C`;
