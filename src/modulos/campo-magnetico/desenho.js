/**
 * Funções de desenho no Canvas 2D (sem física aqui).
 * Coordenadas em pixels de tela, exceto quando indicado.
 */
import {
  DISCO,
  amostrarContorno,
  caminhoDaFerradura,
  chaveDaForma,
  comprimentoDaBarra,
  contornoLocal,
  larguraDaBarra,
  pontoDaFerradura,
  trechoDaFerradura,
} from './imas.js';
import { dominiosDoIma, linhaDoCorte } from './quebrar.js';
import { marcasRegua } from './regua.js';

export const CORES = {
  fundo: '#fbf8f1',
  norte: '#c62828',
  sul: '#1f4e8c',
  linha: 'rgba(60, 72, 88, 0.55)',
  bussolaAro: 'rgba(60, 60, 60, 0.35)',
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
 * Desenha um ímã (ou um pedaço de ímã quebrado).
 * @param {object} ima
 * @param {{x:number,y:number}} centro posição do ímã em pixels
 * @param {number} escala pixels por metro
 * @param {boolean} selecionado
 * @param {{verDentro?: boolean, semLetras?: boolean, semSombra?: boolean}} [opcoes]
 *   verDentro: mostra os domínios magnéticos (setinhas do Sul para o
 *   Norte) dentro do ímã; semLetras/semSombra: para os ícones pequenos
 */
export function desenharIma(ctx, ima, centro, escala, selecionado, opcoes = {}) {
  ctx.save();
  ctx.translate(centro.x, centro.y);
  ctx.rotate(ima.angulo);

  if (selecionado) {
    const chave = chaveDaForma(ima);
    contornosSelecao[chave] ??= amostrarContorno(ima, 0.004, 160);
    ctx.beginPath();
    for (const p of contornosSelecao[chave]) ctx.lineTo(p.x * escala, p.y * escala);
    ctx.closePath();
    ctx.fillStyle = 'rgba(179, 84, 30, 0.12)';
    ctx.fill();
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (!opcoes.semSombra) {
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
  }
  let letras;
  if (ima.tipo === 'barra') letras = corpoBarra(ctx, ima, escala, opcoes);
  else if (ima.tipo === 'disco') letras = corpoDisco(ctx, ima, escala);
  else letras = corpoFerradura(ctx, ima, escala);
  ctx.shadowColor = 'transparent';
  if (opcoes.verDentro) desenharDominios(ctx, ima, escala);
  if (!opcoes.semLetras) desenharLetras(ctx, ima, letras, !!opcoes.verDentro);
  ctx.restore();
}

/** Corpo da barra: metade Sul (atrás) e metade Norte (à frente). */
function corpoBarra(ctx, ima, escala, opcoes) {
  const L = comprimentoDaBarra(ima) * escala;
  const W = larguraDaBarra(ima) * escala;
  ctx.fillStyle = CORES.sul;
  ctx.fillRect(-L / 2, -W / 2, L / 2, W);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = CORES.norte;
  ctx.fillRect(0, -W / 2, L / 2, W);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-L / 2, -W / 2, L, W);
  if (opcoes.verDentro || L < 34 || W < 16) {
    // letras do lado de fora, junto de cada ponta: não escondem as setas
    // e cabem até nos pedaços pequenos
    const pequeno = L < 34;
    const tamanho = pequeno ? 10 : 13;
    const m = pequeno ? 0 : Math.min(L / 4, 9);
    return {
      tamanho,
      fora: true,
      n: { x: L / 2 - m, y: -W / 2 - tamanho * 0.8 },
      s: { x: -L / 2 + m, y: -W / 2 - tamanho * 0.8 },
    };
  }
  return { tamanho: Math.min(W * 0.6, L * 0.4), n: { x: L / 4, y: 0 }, s: { x: -L / 4, y: 0 } };
}

/**
 * Corpo do disco (magnetizado ao longo de um diâmetro: metade Sul à
 * esquerda, metade Norte à direita) ou de uma metade dele. Na metade, a
 * cor muda no meio do pedaço, ao longo do eixo: cada metade também tem
 * um lado Sul e um lado Norte.
 */
function corpoDisco(ctx, ima, escala) {
  const r = DISCO.raio * escala;
  const o = ima.origem ?? { x: 0, y: 0 };
  ctx.save();
  ctx.translate(-o.x * escala, -o.y * escala); // referencial do disco inteiro
  const d = ima.metade;
  const forma = () => {
    ctx.beginPath();
    if (d === undefined) ctx.arc(0, 0, r, 0, Math.PI * 2);
    else {
      ctx.arc(0, 0, r, d - Math.PI / 2, d + Math.PI / 2);
      ctx.closePath();
    }
  };
  // onde a cor muda (x, no referencial do disco inteiro)
  let meio = 0;
  if (d !== undefined && Math.abs(Math.cos(d)) > 0.5) meio = (Math.cos(d) * r) / 2;
  forma();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = CORES.sul;
  ctx.fillRect(-r - 2, -r - 2, meio + r + 2, 2 * r + 4);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = CORES.norte;
  ctx.fillRect(meio, -r - 2, r - meio + 2, 2 * r + 4);
  ctx.restore();
  ctx.shadowColor = 'transparent';
  forma();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  if (d === undefined) {
    return { tamanho: r * 0.7, n: { x: r * 0.45, y: 0 }, s: { x: -r * 0.45, y: 0 } };
  }
  // letras no meio de cada parte (Sul e Norte), na altura do centro de massa
  const yc = Math.sin(d) * Math.abs(Math.sin(d)) * r * 0.42;
  let xs = -r * 0.45;
  let xn = r * 0.45;
  if (meio !== 0) {
    const curva = (meio + Math.sign(meio) * r) / 2; // entre o meio e a borda
    const reta = meio / 2; // entre o corte e o meio
    xs = meio > 0 ? reta : curva;
    xn = meio > 0 ? curva : reta;
  }
  return {
    tamanho: r * 0.55,
    n: { x: xn - o.x * escala, y: yc - o.y * escala },
    s: { x: xs - o.x * escala, y: yc - o.y * escala },
  };
}

/**
 * Corpo da ferradura (ou de um pedaço): uma faixa ao longo da linha
 * central. A metade do lado da ponta Norte é vermelha e a outra, azul;
 * faixas claras marcam as faces dos polos.
 */
function corpoFerradura(ctx, ima, escala) {
  const t = trechoDaFerradura(ima);
  const o = ima.origem ?? { x: 0, y: 0 };
  const e = escala;
  const wc = (t.w0 + t.w1) / 2;
  const um = (t.u0 + t.u1) / 2;
  ctx.save();
  ctx.translate(-o.x * e, -o.y * e); // referencial da ferradura inteira
  ctx.lineWidth = (t.w1 - t.w0) * e;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const tracar = (ua, ub) => {
    ctx.beginPath();
    for (const p of caminhoDaFerradura(ua, ub, wc)) ctx.lineTo(p.x * e, p.y * e);
  };
  tracar(um, t.u1);
  ctx.strokeStyle = CORES.sul;
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  tracar(t.u0, um);
  ctx.strokeStyle = CORES.norte;
  ctx.stroke();
  // faixas claras nas faces dos polos (nas pontas do pedaço)
  const faixa = Math.min(0.008, (t.u1 - t.u0) / 5);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  tracar(t.u0, t.u0 + faixa);
  ctx.stroke();
  tracar(t.u1 - faixa, t.u1);
  ctx.stroke();
  ctx.restore();
  const recuo = Math.min(0.016, (t.u1 - t.u0) / 4);
  const pn = pontoDaFerradura(t.u0 + recuo, wc);
  const ps = pontoDaFerradura(t.u1 - recuo, wc);
  return {
    tamanho: (t.w1 - t.w0) * e * 0.65,
    n: { x: (pn.x - o.x) * e, y: (pn.y - o.y) * e },
    s: { x: (ps.x - o.x) * e, y: (ps.y - o.y) * e },
  };
}

/** Letras N e S dos polos (sempre "em pé"). */
function desenharLetras(ctx, ima, letras, verDentro) {
  const fora = letras.fora || verDentro;
  ctx.font = `bold ${Math.max(fora ? 10 : 11, Math.round(letras.tamanho))}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (fora) {
    // com contorno branco: aparecem fora do ímã e por cima das setas
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    for (const [t, pos, cor] of [['N', letras.n, CORES.norte], ['S', letras.s, CORES.sul]]) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(-ima.angulo);
      ctx.strokeText(t, 0, 1);
      ctx.fillStyle = cor;
      ctx.fillText(t, 0, 1);
      ctx.restore();
    }
    return;
  }
  ctx.fillStyle = '#ffffff';
  letra(ctx, 'N', letras.n.x, letras.n.y, ima.angulo);
  letra(ctx, 'S', letras.s.x, letras.s.y, ima.angulo);
}

/**
 * Domínios magnéticos dentro do ímã: setinhas do Sul para o Norte. O
 * espaçamento é de 0,5 cm, ou 1 cm se a tela for pequena (setas de pelo
 * menos ~12 px).
 */
function desenharDominios(ctx, ima, escala) {
  const espacamento = 0.005 * escala >= 12 ? 0.005 : 0.01;
  const passo = espacamento * escala;
  const meia = passo * 0.34;
  const ponta = Math.max(3, passo * 0.2);
  const dominios = dominiosDoIma(ima, espacamento);
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, passo * 0.1);
  ctx.lineCap = 'round';
  for (const d of dominios) {
    ctx.save();
    ctx.translate(d.x * escala, d.y * escala);
    ctx.rotate(d.angulo);
    // cada domínio (região), bem de leve
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-passo / 2 + 1, -passo / 2 + 1, passo - 2, passo - 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-meia, 0);
    ctx.lineTo(meia - ponta * 0.6, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(meia, 0);
    ctx.lineTo(meia - ponta, -ponta * 0.7);
    ctx.lineTo(meia - ponta, ponta * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Linha tracejada de um corte sobre o ímã (antes de cortar), para mostrar
 * onde ele será feito.
 */
export function desenharLinhaDoCorte(ctx, ima, centro, escala, corte) {
  const pts = linhaDoCorte(ima, corte);
  ctx.save();
  ctx.translate(centro.x, centro.y);
  ctx.rotate(ima.angulo);
  ctx.beginPath();
  for (const p of pts) ctx.lineTo(p.x * escala, p.y * escala);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Ícone de um corte (para o botão): o ímã, sem girar, com a linha
 * tracejada do corte, do tamanho que o CSS dá ao `canvas`.
 */
export function desenharIconeDoCorte(canvas, ima, corte) {
  const dpr = globalThis.devicePixelRatio || 1;
  const largura = canvas.clientWidth || 44;
  const altura = canvas.clientHeight || 26;
  canvas.width = Math.round(largura * dpr);
  canvas.height = Math.round(altura * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, largura, altura);
  const forma = { ...ima, angulo: 0 };
  const pts = [...contornoLocal(forma, 0), ...linhaDoCorte(forma, corte)];
  const x0 = Math.min(...pts.map((p) => p.x));
  const x1 = Math.max(...pts.map((p) => p.x));
  const y0 = Math.min(...pts.map((p) => p.y));
  const y1 = Math.max(...pts.map((p) => p.y));
  const escala = Math.min((largura - 4) / (x1 - x0), (altura - 4) / (y1 - y0));
  const centro = { x: largura / 2 - ((x0 + x1) / 2) * escala, y: altura / 2 - ((y0 + y1) / 2) * escala };
  desenharIma(ctx, forma, centro, escala, false, { semLetras: true, semSombra: true });
  const linha = linhaDoCorte(forma, corte);
  ctx.save();
  ctx.translate(centro.x, centro.y);
  ctx.beginPath();
  for (const p of linha) ctx.lineTo(p.x * escala, p.y * escala);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([3, 2]);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.5;
  ctx.stroke();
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
  ctx.font = '600 11px Nunito, system-ui, sans-serif';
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
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.fillText('N', x, y - 25);
  ctx.font = '600 10px Nunito, system-ui, sans-serif';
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
  ctx.font = `bold ${Math.round(Math.max(8, raio / 3.75))}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#555';
  const d = raio - Math.max(12, raio * 0.4);
  ctx.fillText('N', p.x, p.y - d);
  ctx.fillText('S', p.x, p.y + d);
  ctx.fillText('L', p.x + d, p.y);
  ctx.fillText('O', p.x - d, p.y);
  // agulha: metade vermelha (Norte da agulha) aponta no sentido de B
  const c = Math.cos(angulo);
  const s = Math.sin(angulo);
  const comp = raio - 7;
  const meia = Math.max(4, raio / 7.5);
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
  ctx.font = '600 12px Nunito, system-ui, sans-serif';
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
  ctx.font = `bold ${tam}px Nunito, system-ui, sans-serif`;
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

/**
 * Fio deitado na mesa, visto de cima: um segmento de cobre com as pontas
 * (os contatos) e setas no sentido da corrente. A sombra na mesa, deslocada
 * conforme a altura, mostra que o fio passa por cima das bússolas.
 * Desligado, o fio fica sem setas.
 */
export function desenharFioDeitado(ctx, obj, centro, escala, selecionado) {
  const dir = obj.sentido > 0 ? 1 : -1;
  const ux = Math.cos(obj.angulo);
  const uy = Math.sin(obj.angulo);
  const meio = (obj.comprimento / 2) * escala;
  const a = { x: centro.x - ux * meio, y: centro.y - uy * meio };
  const b = { x: centro.x + ux * meio, y: centro.y + uy * meio };
  const grossura = 5;
  ctx.save();
  if (selecionado) {
    contornoSelecao(ctx, () => {
      const nx = -uy * 12;
      const ny = ux * 12;
      const ex = ux * 12;
      const ey = uy * 12;
      ctx.moveTo(a.x - ex + nx, a.y - ey + ny);
      ctx.lineTo(b.x + ex + nx, b.y + ey + ny);
      ctx.lineTo(b.x + ex - nx, b.y + ey - ny);
      ctx.lineTo(a.x - ex - nx, a.y - ey - ny);
      ctx.closePath();
    });
  }
  // sombra na mesa: mais longe e mais apagada quanto mais alto o fio
  const sombra = Math.min(14, 2 + obj.altura * escala * 0.35);
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(0, 0, 0, ${Math.max(0.08, 0.22 - obj.altura * 3)})`;
  ctx.lineWidth = grossura + 1;
  ctx.filter = 'blur(1.5px)';
  ctx.beginPath();
  ctx.moveTo(a.x + sombra * 0.6, a.y + sombra);
  ctx.lineTo(b.x + sombra * 0.6, b.y + sombra);
  ctx.stroke();
  ctx.filter = 'none';
  // o fio de cobre, com um brilho no meio
  ctx.strokeStyle = '#8d4a12';
  ctx.lineWidth = grossura + 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = COBRE;
  ctx.lineWidth = grossura;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // contatos nas pontas
  for (const p of [a, b]) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#5d4037';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // setas no sentido da corrente
  if (obj.ligado !== false) {
    const cabem = Math.max(1, Math.min(4, Math.floor((2 * meio) / 70)));
    for (let k = 0; k < cabem; k++) {
      const t = ((k + 0.5) / cabem - 0.5) * 2 * meio;
      const px = centro.x + ux * t;
      const py = centro.y + uy * t;
      const fx = ux * dir;
      const fy = uy * dir;
      ctx.beginPath();
      ctx.moveTo(px + fx * 8, py + fy * 8);
      ctx.lineTo(px - fx * 5 - fy * 6, py - fy * 5 + fx * 6);
      ctx.lineTo(px - fx * 5 + fy * 6, py - fy * 5 - fx * 6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = CORES.texto;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Cor dos símbolos do campo perpendicular à tela (⊙ e ⊗). */
export const COR_CAMPO_Z = '#00796b';

/**
 * Símbolo do campo perpendicular à tela num ponto da mesa:
 * ⊙ = saindo da tela; ⊗ = entrando. `forca` (0 a 1) deixa o símbolo mais
 * forte onde o campo é maior.
 */
export function desenharCampoZ(ctx, p, raio, saindo, forca) {
  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * Math.max(0, Math.min(1, forca));
  ctx.strokeStyle = COR_CAMPO_Z;
  ctx.fillStyle = COR_CAMPO_Z;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
  ctx.stroke();
  if (saindo) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.4, raio * 0.3), 0, Math.PI * 2);
    ctx.fill();
  } else {
    const d = raio * 0.62;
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
 * Legenda dos símbolos ⊙ e ⊗, num canto da tela: (x, y) é o canto de cima
 * à esquerda; com `direita`, a legenda termina em x (canto de cima à direita).
 */
export function desenharLegendaCampoZ(ctx, x, y, direita = false) {
  ctx.save();
  const texto1 = 'campo saindo da tela';
  const texto2 = 'campo entrando na tela';
  ctx.font = '12px Nunito, system-ui, sans-serif';
  const w = 34 + Math.max(ctx.measureText(texto1).width, ctx.measureText(texto2).width);
  if (direita) x -= w;
  ctx.fillStyle = 'rgba(251, 248, 241, 0.9)';
  ctx.strokeStyle = 'rgba(0, 121, 107, 0.4)';
  ctx.lineWidth = 1;
  retanguloRedondo(ctx, x, y, w, 44, 6);
  ctx.fill();
  ctx.stroke();
  desenharCampoZ(ctx, { x: x + 15, y: y + 13 }, 6, true, 1);
  desenharCampoZ(ctx, { x: x + 15, y: y + 31 }, 6, false, 1);
  ctx.fillStyle = CORES.texto;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto1, x + 27, y + 13.5);
  ctx.fillText(texto2, x + 27, y + 31.5);
  ctx.restore();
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
 * Medidas da sonda do gaussímetro, em pixels, no referencial da sonda:
 * origem na ponta (o sensor Hall, onde o campo é medido) e v crescendo
 * da ponta para o cabo.
 */
export const SONDA_PX = { haste: 46, cabo: 34, larguraHaste: 4, larguraCabo: 12 };
/** Comprimento total da sonda (px). */
export const COMPRIMENTO_SONDA = SONDA_PX.haste + SONDA_PX.cabo;

/** Mostrador digital do gaussímetro (px). */
export const MOSTRADOR_PX = { largura: 140, altura: 148 };

/**
 * Tamanho do mostrador em cada modo:
 *  - 'completo' (computador): visor, botões de unidade e faixa dos eixos;
 *  - 'compacto' (celular): só o visor (unidade e eixos ficam no painel do objeto);
 *  - 'recolhido' (celular): uma linha com |B|.
 */
export const TAMANHOS_MOSTRADOR = {
  completo: MOSTRADOR_PX,
  compacto: { largura: 120, altura: 80 },
  recolhido: { largura: 120, altura: 28 },
};

export const tamanhoDoMostrador = (modo = 'completo') => TAMANHOS_MOSTRADOR[modo] ?? MOSTRADOR_PX;

/**
 * Pequenos eixos x e y junto ao visor, mostrando a convenção em uso:
 *  - 'tela': x para a direita e y para cima;
 *  - 'sonda': girados com a sonda (y para a ponta, x perpendicular,
 *    para a direita de quem olha para a ponta). `angulo` é o giro da sonda.
 */
export function desenharEixosVisor(ctx, k, eixos, angulo) {
  // os eixos giram em volta do centro de um quadradinho, à esquerda da faixa
  const o = { x: k.x + k.h / 2, y: k.y + k.h / 2 };
  const L = 8;
  // direções na tela (y para baixo)
  const ex = eixos === 'sonda' ? { x: Math.cos(angulo), y: Math.sin(angulo) } : { x: 1, y: 0 };
  const ey = eixos === 'sonda' ? { x: Math.sin(angulo), y: -Math.cos(angulo) } : { x: 0, y: -1 };
  ctx.save();
  retanguloRedondo(ctx, k.x, k.y, k.w, k.h, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#90a4ae';
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(o.x, o.y, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = '#37474f';
  ctx.fill();
  for (const [e, cor, nome] of [
    [ex, '#b71c1c', 'x'],
    [ey, '#0d3c7a', 'y'],
  ]) {
    const fim = { x: o.x + e.x * L, y: o.y + e.y * L };
    ctx.strokeStyle = cor;
    ctx.fillStyle = cor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(fim.x, fim.y);
    ctx.stroke();
    desenharSeta(ctx, fim, { x: fim.x + e.x, y: fim.y + e.y }, 4.5);
    ctx.font = 'bold 10px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nome, o.x + e.x * (L + 5), o.y + e.y * (L + 5));
  }
  ctx.fillStyle = '#263238';
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(eixos === 'sonda' ? 'Eixos da sonda ⇄' : 'Eixos da tela ⇄', k.x + k.h + 6, k.y + k.h / 2 + 0.5);
  ctx.restore();
}

/** Unidades do seletor do mostrador, na ordem dos botões. */
const BOTOES_UNIDADE = [
  ['uT', 'µT'],
  ['mT', 'mT'],
  ['G', 'G'],
];

/**
 * Partes "clicáveis" do mostrador cujo canto de cima à esquerda está em
 * (x, y): o botão ⓘ e os três botões de unidade.
 * @returns {{info:{x:number,y:number,r:number},
 *            unidades:Array<{unidade:string,x:number,y:number,w:number,h:number}>}}
 */
export function partesDoMostrador(x, y, modo = 'completo') {
  const { largura: w, altura: h } = tamanhoDoMostrador(modo);
  if (modo !== 'completo') {
    // só o botão de recolher/abrir o mostrador (o toque vale num círculo maior)
    return { recolher: { x: x + w - 13, y: y + (modo === 'recolhido' ? h / 2 : 12), r: 9 }, unidades: [], info: null, eixos: null };
  }
  const lw = (w - 12) / 3;
  return {
    info: { x: x + w - 15, y: y + 12, r: 10 },
    unidades: BOTOES_UNIDADE.map(([unidade], i) => ({ unidade, x: x + 6 + i * lw, y: y + 84, w: lw, h: 22 })),
    // faixa dos eixos (tocar troca entre os eixos da tela e os da sonda)
    eixos: { x: x + 6, y: y + 110, w: w - 12, h: 34 },
    recolher: null,
  };
}

/** Caminho de um retângulo de cantos arredondados. */
function retanguloRedondo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/**
 * Sonda do gaussímetro: haste fina com o sensor Hall na ponta e o cabo.
 * `p` é a ponta (px); `angulo` = 0 com a ponta para cima.
 */
export function desenharSonda(ctx, p, angulo, selecionada) {
  const { haste, cabo, larguraHaste: lh, larguraCabo: lc } = SONDA_PX;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angulo);
  if (selecionada) {
    retanguloRedondo(ctx, -lc / 2 - 7, -9, lc + 14, haste + cabo + 16, 9);
    ctx.fillStyle = 'rgba(179, 84, 30, 0.12)';
    ctx.fill();
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // haste metálica
  const g = ctx.createLinearGradient(-lh / 2, 0, lh / 2, 0);
  g.addColorStop(0, '#78909c');
  g.addColorStop(0.5, '#eceff1');
  g.addColorStop(1, '#78909c');
  ctx.fillStyle = g;
  ctx.fillRect(-lh / 2, 2, lh, haste);
  // cabo (onde se segura a sonda)
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  retanguloRedondo(ctx, -lc / 2, haste, lc, cabo, 4);
  ctx.fillStyle = '#263238';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#546e7a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k <= 3; k++) {
    ctx.moveTo(-lc / 2 + 3, haste + 6 + k * 5);
    ctx.lineTo(lc / 2 - 3, haste + 6 + k * 5);
  }
  ctx.stroke();
  // sensor Hall: a plaquinha na ponta
  ctx.fillStyle = '#37474f';
  ctx.fillRect(-3.5, -1, 7, 9);
  // o ponto de medida
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ff7043';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

/**
 * Fio que liga o fim do cabo da sonda (`de`, saindo na direção `dir`) ao
 * mostrador (`ate`, entrando na direção `dirAte`).
 */
export function desenharFioSonda(ctx, de, dir, ate, dirAte) {
  const d = Math.max(30, Math.min(90, Math.hypot(ate.x - de.x, ate.y - de.y) / 2));
  ctx.save();
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(de.x, de.y);
  ctx.bezierCurveTo(de.x + dir.x * d, de.y + dir.y * d, ate.x + dirAte.x * d, ate.y + dirAte.y * d, ate.x, ate.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Mostrador digital do gaussímetro, com o canto de cima à esquerda em
 * (x, y).
 * @param {object} m
 * @param {string} m.titulo ex.: "Gaussímetro 1"
 * @param {Array<{rotulo:string, valor:string, cor?:string}>|null} m.linhas
 *   Bx, By e |B| já formatados; null quando a ponta está dentro de um ímã
 * @param {string} [m.aviso] texto quando não há leitura
 * @param {string} m.unidade 'uT', 'mT' ou 'G'
 * @param {boolean} m.selecionado
 */
export function desenharMostrador(ctx, x, y, m) {
  const modo = m.modo ?? 'completo';
  if (modo !== 'completo') {
    desenharMostradorPequeno(ctx, x, y, m, modo);
    return;
  }
  const { largura: w, altura: h } = MOSTRADOR_PX;
  ctx.save();
  if (m.selecionado) {
    retanguloRedondo(ctx, x - 5, y - 5, w + 10, h + 10, 12);
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // caixa do aparelho
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  retanguloRedondo(ctx, x, y, w, h, 9);
  ctx.fillStyle = '#eceff1';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#37474f';
  ctx.stroke();
  // nome
  ctx.fillStyle = '#263238';
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.titulo, x + 8, y + 12.5);
  // botão "Mais informações" (ⓘ)
  const partes = partesDoMostrador(x, y);
  const { info } = partes;
  ctx.beginPath();
  ctx.arc(info.x, info.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#1f4e8c';
  ctx.stroke();
  ctx.fillStyle = '#1f4e8c';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('i', info.x, info.y + 0.5);
  // visor de cristal líquido
  retanguloRedondo(ctx, x + 6, y + 24, w - 12, 56, 4);
  ctx.fillStyle = '#c5d6b8';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#7d8f73';
  ctx.stroke();
  ctx.textBaseline = 'middle';
  if (m.linhas) {
    // com Bz (fios deitados), 4 linhas: um pouco mais juntas
    const passo = m.linhas.length > 3 ? 12.5 : 16;
    const fonte = m.linhas.length > 3 ? 11.5 : 13;
    m.linhas.forEach((l, i) => {
      const yy = y + 24 + 3 + passo * (i + 0.5) + (m.linhas.length > 3 ? 0 : 1);
      ctx.font = `bold 12px Nunito, Nunito, system-ui, sans-serif`;
      ctx.fillStyle = l.cor ?? '#1b2a1b';
      ctx.textAlign = 'left';
      ctx.fillText(l.rotulo, x + 11, yy);
      ctx.font = `bold ${fonte}px Nunito, system-ui, sans-serif`;
      ctx.fillStyle = '#1b2a1b';
      ctx.textAlign = 'right';
      ctx.fillText(l.valor, x + w - 11, yy);
    });
  } else {
    ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
    ctx.fillStyle = '#1b2a1b';
    ctx.textAlign = 'center';
    ctx.fillText(m.aviso ?? '', x + w / 2, y + 52);
  }
  // eixos em uso: pequenos eixos x e y e o nome da convenção
  desenharEixosVisor(ctx, partes.eixos, m.eixos ?? 'tela', m.angulo ?? 0);
  // seletor de unidade
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const [i, b] of partes.unidades.entries()) {
    const ligado = b.unidade === m.unidade;
    retanguloRedondo(ctx, b.x + 1, b.y, b.w - 2, b.h, 5);
    ctx.fillStyle = ligado ? '#1f4e8c' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1f4e8c';
    ctx.stroke();
    ctx.fillStyle = ligado ? '#ffffff' : '#1f4e8c';
    ctx.fillText(BOTOES_UNIDADE[i][1], b.x + b.w / 2, b.y + b.h / 2 + 0.5);
  }
  ctx.restore();
}

/**
 * Mostrador do celular: menor (só o visor) ou recolhido numa linha com |B|.
 * O botão no canto recolhe ou abre o mostrador.
 */
function desenharMostradorPequeno(ctx, x, y, m, modo) {
  const { largura: w, altura: h } = tamanhoDoMostrador(modo);
  const partes = partesDoMostrador(x, y, modo);
  ctx.save();
  if (m.selecionado) {
    retanguloRedondo(ctx, x - 4, y - 4, w + 8, h + 8, 10);
    ctx.strokeStyle = CORES.selecao;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  retanguloRedondo(ctx, x, y, w, h, 8);
  ctx.fillStyle = modo === 'recolhido' ? '#c5d6b8' : '#eceff1';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#37474f';
  ctx.stroke();
  ctx.textBaseline = 'middle';
  const modulo = m.linhas?.find((l) => l.rotulo === '|B|');
  if (modo === 'recolhido') {
    ctx.fillStyle = '#1b2a1b';
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
    const numero = /\d+$/.exec(m.titulo)?.[0];
    const texto = modulo ? `${numero ? `${numero}: ` : ''}|B| ${modulo.valor}` : m.aviso ?? '';
    ctx.fillText(texto, x + 8, y + h / 2 + 0.5, w - 34);
  } else {
    ctx.fillStyle = '#263238';
    ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(m.titulo, x + 7, y + 11.5, w - 30);
    retanguloRedondo(ctx, x + 5, y + 22, w - 10, 52, 4);
    ctx.fillStyle = '#c5d6b8';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#7d8f73';
    ctx.stroke();
    if (m.linhas) {
      const passo = m.linhas.length > 3 ? 12 : 16;
      const fonte = m.linhas.length > 3 ? 11.5 : 13;
      m.linhas.forEach((l, i) => {
        const yy = y + 22 + 2 + passo * (i + 0.5);
        ctx.font = `bold ${m.linhas.length > 3 ? 11 : 12}px Nunito, system-ui, sans-serif`;
        ctx.fillStyle = l.cor ?? '#1b2a1b';
        ctx.textAlign = 'left';
        ctx.fillText(l.rotulo, x + 9, yy);
        ctx.font = `bold ${fonte}px Nunito, system-ui, sans-serif`;
        ctx.fillStyle = '#1b2a1b';
        ctx.textAlign = 'right';
        ctx.fillText(l.valor, x + w - 9, yy);
      });
    } else {
      ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
      ctx.fillStyle = '#1b2a1b';
      ctx.textAlign = 'center';
      ctx.fillText(m.aviso ?? '', x + w / 2, y + 48);
    }
  }
  // botão de recolher (−) ou abrir (+)
  const b = partes.recolher;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#1f4e8c';
  ctx.stroke();
  ctx.strokeStyle = '#1f4e8c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x - 4, b.y);
  ctx.lineTo(b.x + 4, b.y);
  if (modo === 'recolhido') {
    ctx.moveTo(b.x, b.y - 4);
    ctx.lineTo(b.x, b.y + 4);
  }
  ctx.stroke();
  ctx.restore();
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
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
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

/** Seta de a até b, com contorno claro para aparecer sobre as linhas. */
function vetor(ctx, a, b, cor, largura) {
  const comp = Math.hypot(b.x - a.x, b.y - a.y);
  if (comp < 2) return;
  const ponta = Math.min(4 + largura * 1.6, comp * 0.6);
  const ux = (b.x - a.x) / comp;
  const uy = (b.y - a.y) / comp;
  const fimLinha = { x: b.x - ux * ponta * 0.7, y: b.y - uy * ponta * 0.7 };
  for (const [c, l] of [
    ['rgba(255, 255, 255, 0.85)', largura + 3],
    [cor, largura],
  ]) {
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.lineWidth = l;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(fimLinha.x, fimLinha.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - ux * ponta - uy * ponta * 0.5, b.y - uy * ponta + ux * ponta * 0.5);
    ctx.lineTo(b.x - ux * ponta + uy * ponta * 0.5, b.y - uy * ponta - ux * ponta * 0.5);
    ctx.closePath();
    if (c === cor) ctx.fill();
    else ctx.stroke();
  }
}

/**
 * Diagrama de vetores na ponta da sonda `p` (px): uma seta para o campo de
 * cada fonte (na cor dela) e a seta do campo resultante, mais grossa. As
 * parcelas também aparecem tracejadas, uma depois da outra ("ponta com
 * cauda"), terminando na ponta da resultante: é a soma vetorial.
 * `parcelas` e `total` em tesla, com y para CIMA. A seta mais longa tem
 * `comprimento` px; as outras ficam na mesma escala.
 */
export function desenharVetoresSonda(ctx, p, parcelas, total, corTotal, comprimento = 72) {
  const maior = Math.max(Math.hypot(total.bx, total.by), ...parcelas.map((q) => Math.hypot(q.bx, q.by)));
  if (!(maior > 0)) return;
  const k = comprimento / maior;
  const fim = (v, de) => ({ x: de.x + v.bx * k, y: de.y - v.by * k }); // na tela, y para baixo
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (parcelas.length > 1) {
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    let de = p;
    for (const q of parcelas) {
      const ate = fim(q, de);
      ctx.strokeStyle = q.cor;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(de.x, de.y);
      ctx.lineTo(ate.x, ate.y);
      ctx.stroke();
      de = ate;
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  for (const q of parcelas) vetor(ctx, p, fim(q, p), q.cor, 2.5);
  vetor(ctx, p, fim(total, p), corTotal, 5);
  ctx.restore();
}

/** Cor das setas de força e do torque (roxo). */
export const COR_FORCA = '#7b1fa2';
const formatoNewton = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 2 });

/** Texto de uma força em newtons ("0,012 N"). */
export function textoNewton(f) {
  return `${formatoNewton.format(f)} N`;
}

/**
 * Seta da força magnética sobre um ímã (roxa, a partir do centro de
 * massa `p`, em pixels), com o valor em newtons, e um pequeno arco do
 * torque (o sentido em que ele tende a girar o ímã). O comprimento da
 * seta cresce com o logaritmo da força: dá para ver forças de 0,0001 N a
 * 1 N na mesma tela.
 */
export function desenharForcaIma(ctx, p, fx, fy, tau) {
  ctx.save();
  ctx.strokeStyle = COR_FORCA;
  ctx.fillStyle = COR_FORCA;
  ctx.lineCap = 'round';
  const F = Math.hypot(fx, fy);
  if (F >= 1e-4) {
    const L = Math.max(14, Math.min(100, 22 * Math.log10(F / 1e-4) + 14));
    const ux = fx / F;
    const uy = fy / F;
    const fim = { x: p.x + ux * L, y: p.y + uy * L };
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(fim.x, fim.y);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COR_FORCA;
    ctx.stroke();
    desenharSeta(ctx, fim, { x: fim.x + ux, y: fim.y + uy }, 10);
    // o valor, depois da ponta
    const texto = textoNewton(F);
    ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
    ctx.textAlign = ux >= 0 ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    const tx = fim.x + ux * 8 + (ux >= 0 ? 2 : -2);
    const ty = fim.y + uy * 10;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(texto, tx, ty);
    ctx.fillText(texto, tx, ty);
  }
  if (Math.abs(tau) >= 1e-6) {
    // arco: maior para torques maiores; no sentido do giro
    const r = 15;
    const abertura = Math.min(1.5 * Math.PI, 0.3 * Math.PI + 0.3 * Math.PI * Math.log10(Math.abs(tau) / 1e-6));
    const a0 = -Math.PI / 2 - (Math.sign(tau) * abertura) / 2;
    const a1 = a0 + Math.sign(tau) * abertura;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COR_FORCA;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, a0, a1, tau < 0);
    ctx.stroke();
    // ponta da seta no fim do arco, tangente ao giro
    const fim = { x: p.x + r * Math.cos(a1), y: p.y + r * Math.sin(a1) };
    const s = Math.sign(tau);
    const tang = { x: -Math.sin(a1) * s, y: Math.cos(a1) * s };
    desenharSeta(ctx, fim, { x: fim.x + tang.x, y: fim.y + tang.y }, 7);
  }
  ctx.restore();
}

/** Alfinete sobre um ímã fixado. */
export function desenharAlfinete(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = '#424242';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(5, -9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6.5, -12, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#e53935';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}
