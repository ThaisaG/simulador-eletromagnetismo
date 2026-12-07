/**
 * Funções de desenho no Canvas 2D (sem física aqui).
 * Coordenadas em pixels de tela, exceto quando indicado.
 */
import { BARRA, DISCO, FERRADURA, amostrarContorno } from './imas.js';
import { marcasRegua } from './regua.js';

export const CORES = {
  fundo: '#fbf8f1',
  norte: '#c62828',
  sul: '#1f4e8c',
  linha: 'rgba(60, 72, 88, 0.55)',
  bussolaAro: 'rgba(60, 60, 60, 0.35)',
  sensor: '#2e7d32',
  selecao: '#b3541e',
  texto: '#1d1d1d',
};

/** Ponta de seta em `a`, apontando na direção de a → b. */
export function desenharSeta(ctx, a, b, tamanho = 7) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.beginPath();
  ctx.moveTo(a.x + tamanho * Math.cos(ang), a.y + tamanho * Math.sin(ang));
  ctx.lineTo(a.x + tamanho * Math.cos(ang + 2.5), a.y + tamanho * Math.sin(ang + 2.5));
  ctx.lineTo(a.x + tamanho * Math.cos(ang - 2.5), a.y + tamanho * Math.sin(ang - 2.5));
  ctx.closePath();
  ctx.fill();
}

/** Linhas de campo (já em pixels), com setas a cada ~130 px. */
export function desenharLinhas(ctx, linhasTela) {
  ctx.save();
  ctx.strokeStyle = CORES.linha;
  ctx.fillStyle = CORES.linha;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  for (const pts of linhasTela) {
    if (pts.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    let percorrido = 0;
    let proxima = 55;
    for (let i = 1; i < pts.length; i++) {
      percorrido += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (percorrido >= proxima) {
        desenharSeta(ctx, pts[i], { x: 2 * pts[i].x - pts[i - 1].x, y: 2 * pts[i].y - pts[i - 1].y });
        proxima += 130;
      }
    }
  }
  ctx.restore();
}

/**
 * Bússola: aro e agulha (vermelha = Norte da agulha, aponta no sentido de B).
 * Se `ang` for null (campo zero), a agulha não aparece.
 */
export function desenharBussola(ctx, px, py, raio, ang, translucida) {
  ctx.beginPath();
  ctx.arc(px, py, raio, 0, Math.PI * 2);
  ctx.fillStyle = translucida ? 'rgba(255,255,255,0.6)' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = CORES.bussolaAro;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (ang === null) {
    ctx.beginPath();
    ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#9e9e9e';
    ctx.fill();
    return;
  }
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const comp = raio * 0.85;
  const meia = raio * 0.25;
  ctx.beginPath();
  ctx.moveTo(px + comp * c, py + comp * s);
  ctx.lineTo(px - meia * s, py + meia * c);
  ctx.lineTo(px + meia * s, py - meia * c);
  ctx.closePath();
  ctx.fillStyle = CORES.norte;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px - comp * c, py - comp * s);
  ctx.lineTo(px - meia * s, py + meia * c);
  ctx.lineTo(px + meia * s, py - meia * c);
  ctx.closePath();
  ctx.fillStyle = '#9e9e9e';
  ctx.fill();
}

/** Alça redonda (com seta curva) usada para girar ímãs e a régua. */
export function desenharAlca(ctx, de, alca) {
  ctx.save();
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(de.x, de.y);
  ctx.lineTo(alca.x, alca.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(alca.x, alca.y, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(alca.x, alca.y, 5.5, -2.2, 1.4);
  ctx.stroke();
  ctx.restore();
}

/** Letra sempre "em pé", no ponto local (x, y) de um contexto girado. */
function letra(ctx, texto, x, y, angulo) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-angulo);
  ctx.fillText(texto, 0, 1);
  ctx.restore();
}

const contornosSelecao = {};

/**
 * Desenha um ímã.
 * @param {object} ima
 * @param {{x:number,y:number}} centro posição do ímã em pixels
 * @param {number} escala pixels por metro
 * @param {boolean} selecionado
 */
export function desenharIma(ctx, ima, centro, escala, selecionado) {
  ctx.save();
  ctx.translate(centro.x, centro.y);
  ctx.rotate(ima.angulo);

  if (selecionado) {
    contornosSelecao[ima.tipo] ??= amostrarContorno(ima.tipo, 0.004, 160);
    ctx.beginPath();
    for (const p of contornosSelecao[ima.tipo]) ctx.lineTo(p.x * escala, p.y * escala);
    ctx.closePath();
    ctx.fillStyle = 'rgba(179, 84, 30, 0.12)';
    ctx.fill();
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  let tamanhoLetra;
  let posN;
  let posS;

  if (ima.tipo === 'barra') {
    const L = BARRA.comprimento * escala;
    const W = BARRA.largura * escala;
    ctx.fillStyle = CORES.sul;
    ctx.fillRect(-L / 2, -W / 2, L / 2, W);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = CORES.norte;
    ctx.fillRect(0, -W / 2, L / 2, W);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-L / 2, -W / 2, L, W);
    tamanhoLetra = W * 0.6;
    posN = { x: L / 4, y: 0 };
    posS = { x: -L / 4, y: 0 };
  } else if (ima.tipo === 'disco') {
    const r = DISCO.raio * escala;
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.fillStyle = CORES.sul;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = CORES.norte;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    tamanhoLetra = r * 0.7;
    posN = { x: r * 0.45, y: 0 };
    posS = { x: -r * 0.45, y: 0 };
  } else {
    const { pontaX, curvaX, braco, espessura } = FERRADURA;
    const e = escala;
    ctx.lineWidth = espessura * e;
    ctx.lineCap = 'butt';
    // metade Sul (braço de baixo, y > 0)
    ctx.beginPath();
    ctx.moveTo(pontaX * e, braco * e);
    ctx.lineTo(curvaX * e, braco * e);
    ctx.arc(curvaX * e, 0, braco * e, Math.PI / 2, Math.PI, false);
    ctx.strokeStyle = CORES.sul;
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    // metade Norte (braço de cima, y < 0)
    ctx.beginPath();
    ctx.moveTo(pontaX * e, -braco * e);
    ctx.lineTo(curvaX * e, -braco * e);
    ctx.arc(curvaX * e, 0, braco * e, -Math.PI / 2, -Math.PI, true);
    ctx.strokeStyle = CORES.norte;
    ctx.stroke();
    // faixas claras nas pontas (polos)
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    const faixa = 0.008 * e;
    ctx.fillRect(pontaX * e - faixa, (-braco - espessura / 2) * e, faixa, espessura * e);
    ctx.fillRect(pontaX * e - faixa, (braco - espessura / 2) * e, faixa, espessura * e);
    tamanhoLetra = espessura * e * 0.65;
    posN = { x: (pontaX - 0.016) * e, y: -braco * e };
    posS = { x: (pontaX - 0.016) * e, y: braco * e };
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.max(11, Math.round(tamanhoLetra))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  letra(ctx, 'N', posN.x, posN.y, ima.angulo);
  letra(ctx, 'S', posS.x, posS.y, ima.angulo);
  ctx.restore();
}

/** Etiqueta com fundo branco e borda colorida. */
export function desenharEtiqueta(ctx, texto, x, y, largura, cor) {
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.strokeStyle = cor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, largura, 28, 6);
  else ctx.rect(x, y, largura, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CORES.texto;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, x + 8, y + 14.5);
}

/** Altura da régua e folga antes do 0 e depois do fim, em pixels. */
export const REGUA_PX = { altura: 40, folga: 10 };

/**
 * Régua: `zero` é a posição (px) da marca 0; ângulo em rad.
 * `pxPorCm` converte centímetros em pixels.
 */
export function desenharRegua(ctx, zero, angulo, comprimentoCm, escala) {
  const pxPorCm = escala / 100;
  const L = comprimentoCm * pxPorCm;
  const { altura, folga } = REGUA_PX;
  ctx.save();
  ctx.translate(zero.x, zero.y);
  ctx.rotate(angulo);
  ctx.shadowColor = 'rgba(0,0,0,0.2)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(246, 224, 150, 0.9)';
  ctx.fillRect(-folga, 0, L + 2 * folga + 18, altura);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(120, 90, 20, 0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-folga, 0, L + 2 * folga + 18, altura);

  ctx.strokeStyle = '#3b3b3b';
  ctx.fillStyle = '#3b3b3b';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const tamanhos = { grande: 14, media: 9, pequena: 5 };
  ctx.beginPath();
  for (const m of marcasRegua(escala, comprimentoCm)) {
    const x = m.cm * pxPorCm;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, tamanhos[m.tamanho]);
    if (m.rotulo) ctx.fillText(m.rotulo, x, 30);
  }
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillText('cm', L + 11, 30);
  ctx.restore();
}

/** Seta do norte geográfico, no canto da tela (centro em x, y). */
export function desenharNorte(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - 28, y - 34, 56, 70, 8);
  else ctx.rect(x - 28, y - 34, 56, 70);
  ctx.fill();
  ctx.stroke();
  // seta: metade vermelha aponta para o norte
  ctx.fillStyle = CORES.norte;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x + 7, y + 2);
  ctx.lineTo(x, y - 2);
  ctx.lineTo(x - 7, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a8a8a';
  ctx.beginPath();
  ctx.moveTo(x, y + 14);
  ctx.lineTo(x + 7, y + 2);
  ctx.lineTo(x, y - 2);
  ctx.lineTo(x - 7, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CORES.texto;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('N', x, y - 25);
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText('Norte', x, y + 26);
  ctx.restore();
}

/**
 * Bússola avulsa: maior que as da grade, com os pontos cardeais no
 * mostrador (N, L, S, O) e a agulha girando com inércia.
 */
export function desenharBussolaAvulsa(ctx, p, raio, angulo, selecionada) {
  ctx.save();
  // caixa da bússola
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f1ea';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = selecionada ? 3 : 2;
  ctx.strokeStyle = selecionada ? CORES.selecao : '#6d6d6d';
  if (selecionada) ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  // mostrador
  ctx.beginPath();
  ctx.arc(p.x, p.y, raio - 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // marcas a cada 30° e pontos cardeais (norte para cima na tela)
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.moveTo(p.x + (raio - 5) * Math.cos(a), p.y + (raio - 5) * Math.sin(a));
    ctx.lineTo(p.x + (raio - 8) * Math.cos(a), p.y + (raio - 8) * Math.sin(a));
  }
  ctx.stroke();
  ctx.font = 'bold 8px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#555';
  const d = raio - 12;
  ctx.fillText('N', p.x, p.y - d);
  ctx.fillText('S', p.x, p.y + d);
  ctx.fillText('L', p.x + d, p.y);
  ctx.fillText('O', p.x - d, p.y);
  // agulha: metade vermelha (Norte da agulha) aponta no sentido de B
  const c = Math.cos(angulo);
  const s = Math.sin(angulo);
  const comp = raio - 7;
  const meia = 4;
  ctx.beginPath();
  ctx.moveTo(p.x + comp * c, p.y + comp * s);
  ctx.lineTo(p.x - meia * s, p.y + meia * c);
  ctx.lineTo(p.x + meia * s, p.y - meia * c);
  ctx.closePath();
  ctx.fillStyle = CORES.norte;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x - comp * c, p.y - comp * s);
  ctx.lineTo(p.x - meia * s, p.y + meia * c);
  ctx.lineTo(p.x + meia * s, p.y - meia * c);
  ctx.closePath();
  ctx.fillStyle = '#8a8a8a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#333';
  ctx.fill();
  ctx.restore();
}

/** Aviso curto (duas linhas) logo abaixo da bússola, sempre dentro da tela. */
export function desenharAvisoBussola(ctx, p, raio, largura, altura, linhas) {
  ctx.save();
  ctx.font = '600 12px system-ui, sans-serif';
  const w = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 16;
  const h = linhas.length * 16 + 10;
  let x = Math.max(4, Math.min(largura - w - 4, p.x - w / 2));
  let y = p.y + raio + 8;
  if (y + h > altura - 4) y = p.y - raio - 8 - h; // sem espaço embaixo: em cima
  ctx.fillStyle = 'rgba(255, 248, 225, 0.97)';
  ctx.strokeStyle = '#b26a00';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 6);
  else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5d3a00';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  linhas.forEach((l, i) => ctx.fillText(l, x + 8, y + 6 + i * 16));
  ctx.restore();
}

const COBRE = '#b5651d';

/**
 * Símbolo da corrente atravessando a tela, sempre "em pé" (não gira):
 * ⊙ = saindo da tela (ponta da flecha); ⊗ = entrando (cauda da flecha).
 */
export function desenharSimboloCorrente(ctx, p, raio, saindo) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
  ctx.fillStyle = '#fff7ec';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, raio * 0.22);
  ctx.strokeStyle = COBRE;
  ctx.stroke();
  ctx.fillStyle = CORES.texto;
  ctx.strokeStyle = CORES.texto;
  if (saindo) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, raio * 0.28), 0, Math.PI * 2);
    ctx.fill();
  } else {
    const d = raio * 0.5;
    ctx.lineWidth = Math.max(1.3, raio * 0.18);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - d, p.y - d);
    ctx.lineTo(p.x + d, p.y + d);
    ctx.moveTo(p.x + d, p.y - d);
    ctx.lineTo(p.x - d, p.y + d);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Desenha uma fonte de corrente (fio, espira ou solenoide).
 * @param {object} obj
 * @param {{x:number,y:number}} centro posição em pixels
 * @param {number} escala pixels por metro
 * @param {boolean} selecionado
 * @param {{FIO:object, ESPIRA:object, SOLENOIDE:object}} medidas dimensões (m)
 */
export function desenharCorrente(ctx, obj, centro, escala, selecionado, medidas) {
  const { FIO, ESPIRA, SOLENOIDE } = medidas;
  const c = Math.cos(obj.angulo);
  const s = Math.sin(obj.angulo);
  const local = (xl, yl) => ({ x: centro.x + (xl * c - yl * s) * escala, y: centro.y + (xl * s + yl * c) * escala });
  const saindo = obj.sentido > 0;
  ctx.save();

  if (obj.tipo === 'fio') {
    const r = Math.max(10, FIO.raio * escala);
    if (selecionado) contornoSelecao(ctx, () => ctx.arc(centro.x, centro.y, r + 6, 0, Math.PI * 2));
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    desenharSimboloCorrente(ctx, centro, r, saindo);
    ctx.restore();
    return;
  }

  ctx.translate(centro.x, centro.y);
  ctx.rotate(obj.angulo);
  if (obj.tipo === 'espira') {
    const a = ESPIRA.raio * escala;
    const rf = Math.max(8, ESPIRA.raioFio * escala);
    if (selecionado) {
      contornoSelecao(ctx, () => {
        if (ctx.roundRect) ctx.roundRect(-rf - 6, -a - rf - 6, 2 * rf + 12, 2 * a + 2 * rf + 12, rf + 6);
        else ctx.rect(-rf - 6, -a - rf - 6, 2 * rf + 12, 2 * a + 2 * rf + 12);
      });
    }
    // a espira vista de lado, um pouco em perspectiva
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(5, a * 0.22), a, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(181, 101, 29, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    // lado de cima (y local < 0): corrente saindo quando o campo aponta para +eixo
    desenharSimboloCorrente(ctx, local(0, -ESPIRA.raio), rf, saindo);
    desenharSimboloCorrente(ctx, local(0, ESPIRA.raio), rf, !saindo);
    return;
  }

  // solenoide
  const L = SOLENOIDE.comprimento * escala;
  const a = SOLENOIDE.raio * escala;
  const e = SOLENOIDE.espessura * escala;
  if (selecionado) {
    contornoSelecao(ctx, () => ctx.rect(-L / 2 - 8, -a - e / 2 - 8, L + 16, 2 * a + e + 16));
  }
  ctx.fillStyle = 'rgba(181, 101, 29, 0.06)';
  ctx.fillRect(-L / 2, -a, L, 2 * a);
  // quantas voltas cabem no desenho (no celular, nem todas)
  const cabem = Math.max(2, Math.floor(L / 9));
  const desenhadas = Math.min(obj.voltas, cabem);
  const passo = L / desenhadas;
  const rf = Math.max(3, Math.min(6, passo * 0.42, e * 0.9));
  // frente de cada volta: um traço inclinado ligando cima e baixo
  ctx.strokeStyle = 'rgba(181, 101, 29, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let k = 0; k < desenhadas; k++) {
    const x = -L / 2 + (k + 0.5) * passo;
    ctx.moveTo(x, -a);
    ctx.lineTo(x + passo * 0.5, a);
  }
  ctx.stroke();
  // letras N e S nas pontas, por dentro: o solenoide é como um ímã em barra
  const tam = Math.max(11, Math.min(16, Math.round(a * 0.6)));
  ctx.font = `bold ${tam}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [x, nome] of [[L / 2 - tam * 0.8, saindo ? 'N' : 'S'], [-L / 2 + tam * 0.8, saindo ? 'S' : 'N']]) {
    ctx.beginPath();
    ctx.arc(x, 0, tam * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = nome === 'N' ? CORES.norte : CORES.sul;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    letra(ctx, nome, x, 0, obj.angulo);
  }
  ctx.restore();
  for (let k = 0; k < desenhadas; k++) {
    const xl = (-L / 2 + (k + 0.5) * passo) / escala;
    desenharSimboloCorrente(ctx, local(xl, -SOLENOIDE.raio), rf, saindo);
    desenharSimboloCorrente(ctx, local(xl + (passo * 0.5) / escala, SOLENOIDE.raio), rf, !saindo);
  }
}

/** Contorno tracejado de seleção; `caminho` desenha a forma. */
function contornoSelecao(ctx, caminho) {
  ctx.save();
  ctx.beginPath();
  caminho();
  ctx.fillStyle = 'rgba(179, 84, 30, 0.12)';
  ctx.fill();
  ctx.strokeStyle = CORES.selecao;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.restore();
}

/**
 * Medidas do celular virtual, em pixels, no referencial do celular
 * (origem no sensor; v cresce para baixo do aparelho).
 */
export const CELULAR_PX = { largura: 38, altura: 68, topo: -12, raioCanto: 8 };

/**
 * Celular virtual (magnetômetro). `p` é a posição do sensor (px).
 * `angDoCampo` é a direção do campo na tela (rad) ou null; aparece como
 * uma setinha na tela do celular.
 */
export function desenharCelular(ctx, p, angulo, angDoCampo, numero, selecionado) {
  const { largura: w, altura: h, topo, raioCanto } = CELULAR_PX;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angulo);
  const caixa = (folga, raio) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-w / 2 - folga, topo - folga, w + 2 * folga, h + 2 * folga, raio);
    else ctx.rect(-w / 2 - folga, topo - folga, w + 2 * folga, h + 2 * folga);
  };
  if (selecionado) {
    caixa(5, raioCanto + 5);
    ctx.fillStyle = 'rgba(179, 84, 30, 0.12)';
    ctx.fill();
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  caixa(0, raioCanto);
  ctx.fillStyle = '#263238';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // tela do celular
  const telaTopo = topo + 9;
  const telaAlt = h - 18;
  ctx.fillStyle = '#e3f2fd';
  ctx.fillRect(-w / 2 + 3, telaTopo, w - 6, telaAlt);
  // número do celular
  ctx.fillStyle = '#37474f';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(numero), -w / 2 + 6, telaTopo + 3);
  // setinha do campo, no meio da tela
  if (angDoCampo !== null) {
    const cx = 0;
    const cy = telaTopo + telaAlt / 2 + 4;
    const a = angDoCampo - angulo;
    const L = 11;
    const ini = { x: cx - L * Math.cos(a), y: cy - L * Math.sin(a) };
    const fim = { x: cx + L * Math.cos(a), y: cy + L * Math.sin(a) };
    ctx.strokeStyle = '#2e7d32';
    ctx.fillStyle = '#2e7d32';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ini.x, ini.y);
    ctx.lineTo(fim.x, fim.y);
    ctx.stroke();
    desenharSeta(ctx, fim, { x: fim.x + Math.cos(a), y: fim.y + Math.sin(a) }, 6);
  }
  // sensor (o ponto onde o campo é medido), no alto do aparelho
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ff7043';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

/** Caixa com várias linhas de texto (leitura do celular). */
export function desenharCaixaTexto(ctx, linhas, x, y, largura, cor) {
  const alturaLinha = 17;
  const h = linhas.length * alturaLinha + 8;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.strokeStyle = cor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, largura, h, 6);
  else ctx.rect(x, y, largura, h);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'middle';
  linhas.forEach((l, i) => {
    const yy = y + 4 + alturaLinha * (i + 0.5);
    ctx.font = `${l.negrito ? 'bold ' : ''}13px system-ui, sans-serif`;
    ctx.fillStyle = l.cor ?? CORES.texto;
    ctx.textAlign = 'left';
    ctx.fillText(l.rotulo, x + 7, yy);
    if (l.valor !== undefined) {
      ctx.textAlign = 'right';
      ctx.fillText(l.valor, x + largura - 7, yy);
    }
  });
  ctx.restore();
  return h;
}

/** Cor da linha de medida (B × distância). */
export const COR_LINHA_MEDIDA = '#7b1fa2';

/**
 * Linha de medida de A até B (px), com marcas a cada centímetro.
 * `pxPorCm` converte centímetros em pixels.
 */
export function desenharLinhaMedida(ctx, a, b, pxPorCm) {
  const comp = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.save();
  ctx.strokeStyle = COR_LINHA_MEDIDA;
  ctx.fillStyle = COR_LINHA_MEDIDA;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (comp > 0 && pxPorCm >= 6) {
    const ux = (b.x - a.x) / comp;
    const uy = (b.y - a.y) / comp;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let d = pxPorCm; d < comp - 2; d += pxPorCm) {
      const x = a.x + ux * d;
      const y = a.y + uy * d;
      ctx.moveTo(x - uy * 4, y + ux * 4);
      ctx.lineTo(x + uy * 4, y - ux * 4);
    }
    ctx.stroke();
  }
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [p, nome] of [[a, 'A'], [b, 'B']]) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COR_LINHA_MEDIDA;
    ctx.stroke();
    ctx.fillStyle = COR_LINHA_MEDIDA;
    ctx.fillText(nome, p.x, p.y + 0.5);
  }
  ctx.restore();
}
