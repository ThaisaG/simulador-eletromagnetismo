/**
 * Desenho da cena "Ressonância Magnética" no Canvas 2D: o aparelho
 * (solenoide em corte), a fatia do corpo com os prótons, o campo B1 do
 * pulso e a bobina receptora.
 */
import { GRADIENTE_RELATIVO } from './fisica.js';

const COR = {
  norte: '#c62828',
  sul: '#1f4e8c',
  fio: '#b5651d',
  carcaca: '#dfe4ea',
  borda: '#8a96a3',
  tunel: '#f7f9fb',
  pele: '#f6dcc8',
  tecidoA: '#fbe7a1',
  tecidoB: '#cfe3f5',
  campo: 'rgba(31, 78, 140, 0.55)',
  b1: '#7b1fa2',
  gradiente: '#ef6c00',
  texto: '#1d1d1d',
};

/**
 * Divide a tela entre o aparelho e o lado com a bobina receptora e o
 * gráfico. Deitado (tela larga): lado a lado. Em pé: um embaixo do outro.
 */
export function calcularLayout(w, h) {
  if (w >= 1.25 * h) {
    const wa = Math.round(w * 0.64);
    return {
      paisagem: true,
      aparelho: { x: 8, y: 8, w: wa - 12, h: h - 16 },
      bobina: { x: wa + 4, y: 8, w: w - wa - 12, h: Math.min(96, h * 0.28) },
      grafico: { x: wa + 4, y: 8 + Math.min(96, h * 0.28) + 6, w: w - wa - 12, h: h - Math.min(96, h * 0.28) - 22 },
    };
  }
  const ha = Math.round(h * 0.64);
  return {
    paisagem: false,
    aparelho: { x: 6, y: 6, w: w - 12, h: ha - 8 },
    bobina: { x: 6, y: ha + 2, w: 66, h: h - ha - 8 },
    grafico: { x: 76, y: ha + 2, w: w - 82, h: h - ha - 8 },
  };
}

/** Retângulos do aparelho: carcaça, túnel e fatia do corpo. */
export function geometriaAparelho(a) {
  const parede = Math.max(18, Math.min(34, a.h * 0.13));
  const topoTitulo = 18;
  const carcaca = { x: a.x, y: a.y + topoTitulo, w: a.w, h: a.h - topoTitulo };
  const tunel = { x: carcaca.x, y: carcaca.y + parede, w: carcaca.w, h: carcaca.h - 2 * parede };
  const margemX = Math.max(34, tunel.w * 0.1);
  const margemY = Math.max(16, tunel.h * 0.1);
  const fatia = {
    x: tunel.x + margemX,
    y: tunel.y + margemY,
    w: tunel.w - 2 * margemX,
    h: tunel.h - 2 * margemY,
  };
  return { carcaca, tunel, fatia, parede };
}

function retangulo(ctx, r, raio) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, raio);
  else ctx.rect(r.x, r.y, r.w, r.h);
}

function seta(ctx, x0, y0, x1, y1, cor, largura = 2, ponta = 7) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = largura;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(ang) * ponta * 0.6, y1 - Math.sin(ang) * ponta * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ponta * Math.cos(ang - 0.45), y1 - ponta * Math.sin(ang - 0.45));
  ctx.lineTo(x1 - ponta * Math.cos(ang + 0.45), y1 - ponta * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
}

/**
 * O aparelho em corte: carcaça, espiras do solenoide (⊙ em cima e ⊗
 * embaixo: o campo B0 aponta para a direita), o túnel e as setas de B0.
 */
export function desenharAparelho(ctx, a, e) {
  const { carcaca, tunel, fatia, parede } = geometriaAparelho(a);
  ctx.save();
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.fillStyle = '#37474f';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('Aparelho de ressonância (solenoide em corte)', a.x + 2, a.y);
  // carcaça
  retangulo(ctx, carcaca, 14);
  ctx.fillStyle = COR.carcaca;
  ctx.fill();
  ctx.strokeStyle = COR.borda;
  ctx.lineWidth = 2;
  ctx.stroke();
  // túnel
  ctx.fillStyle = COR.tunel;
  ctx.fillRect(tunel.x, tunel.y, tunel.w, tunel.h);
  ctx.strokeStyle = COR.borda;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tunel.x, tunel.y);
  ctx.lineTo(tunel.x + tunel.w, tunel.y);
  ctx.moveTo(tunel.x, tunel.y + tunel.h);
  ctx.lineTo(tunel.x + tunel.w, tunel.y + tunel.h);
  ctx.stroke();
  // espiras do solenoide (fio em corte)
  const r = Math.max(5, Math.min(9, parede * 0.28));
  const n = Math.max(6, Math.floor(carcaca.w / (3.2 * r)));
  const passo = (carcaca.w - 24) / n;
  const ligado = e.b0Ligado;
  for (let i = 0; i < n; i++) {
    const x = carcaca.x + 12 + passo * (i + 0.5);
    for (const [y, saindo] of [
      [carcaca.y + parede / 2, true],
      [tunel.y + tunel.h + parede / 2, false],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = ligado ? '#fff4e6' : '#eceff1';
      ctx.fill();
      ctx.strokeStyle = ligado ? COR.fio : '#9e9e9e';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      if (!ligado) continue;
      ctx.fillStyle = '#1d1d1d';
      ctx.strokeStyle = '#1d1d1d';
      if (saindo) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const k = r * 0.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - k, y - k);
        ctx.lineTo(x + k, y + k);
        ctx.moveTo(x + k, y - k);
        ctx.lineTo(x - k, y + k);
        ctx.stroke();
      }
    }
  }
  // bobinas de gradiente, nas pontas
  if (e.gradiente) {
    ctx.fillStyle = 'rgba(239, 108, 0, 0.18)';
    ctx.strokeStyle = COR.gradiente;
    ctx.lineWidth = 2;
    for (const x of [carcaca.x + 4, carcaca.x + carcaca.w - 16]) {
      for (const y of [carcaca.y + 3, tunel.y + tunel.h + 3]) {
        ctx.beginPath();
        ctx.rect(x, y, 12, parede - 6);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  // setas do campo B0, acima e abaixo da fatia
  if (ligado) {
    const filas = [tunel.y + (fatia.y - tunel.y) / 2, fatia.y + fatia.h + (tunel.y + tunel.h - fatia.y - fatia.h) / 2];
    const nSetas = Math.max(3, Math.floor(tunel.w / 90));
    // rótulo "B0 = …" no começo da fila de cima; as setas desviam dele
    ctx.font = 'bold 13px Nunito, system-ui, sans-serif';
    const rotulo = `B0 = ${e.textoB0}`;
    const fimRotulo = tunel.x + 6 + ctx.measureText(rotulo).width + 8;
    for (const y of filas) {
      for (let i = 0; i < nSetas; i++) {
        const cx = tunel.x + (tunel.w * (i + 0.5)) / nSetas;
        const xi = (cx - (fatia.x + fatia.w / 2)) / (fatia.w / 2);
        // com o gradiente, o campo cresce para a direita (exagerado no desenho)
        const k = e.gradiente ? 1 + 8 * GRADIENTE_RELATIVO * Math.max(-1.2, Math.min(1.2, xi)) : 1;
        const meio = Math.min(28, tunel.w / nSetas / 2 - 6) * k;
        const x0 = y === filas[0] ? Math.max(cx - meio, fimRotulo) : cx - meio;
        if (cx + meio - x0 >= 14) seta(ctx, x0, y, cx + meio, y, COR.campo, 2, 6);
      }
    }
    ctx.fillStyle = COR.sul;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(rotulo, tunel.x + 6, filas[0]);
  }
  ctx.restore();
  return { tunel, fatia };
}

/** A fatia do corpo, com um ou dois tecidos. */
export function desenharFatia(ctx, fatia, doisTecidos) {
  ctx.save();
  retangulo(ctx, fatia, 12);
  ctx.fillStyle = COR.pele;
  ctx.fill();
  if (doisTecidos) {
    ctx.save();
    retangulo(ctx, fatia, 12);
    ctx.clip();
    ctx.fillStyle = COR.tecidoA;
    ctx.fillRect(fatia.x, fatia.y, fatia.w / 2, fatia.h);
    ctx.fillStyle = COR.tecidoB;
    ctx.fillRect(fatia.x + fatia.w / 2, fatia.y, fatia.w / 2, fatia.h);
    ctx.restore();
  }
  retangulo(ctx, fatia, 12);
  ctx.strokeStyle = '#c49a7e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  ctx.fillStyle = '#6d4c41';
  ctx.textBaseline = 'top';
  if (doisTecidos) {
    ctx.textAlign = 'left';
    ctx.fillText('Tecido A', fatia.x + 8, fatia.y + 4);
    ctx.textAlign = 'right';
    ctx.fillText('Tecido B', fatia.x + fatia.w - 8, fatia.y + 4);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText('Fatia do corpo', fatia.x + 8, fatia.y + 4);
  }
  ctx.restore();
}

/**
 * Um próton como um pequeno ímã (seta de S para N) que gira como um pião
 * em torno de B0 (para a direita). `alfa` é a inclinação em relação a B0 e
 * `fase`, o ângulo do giro. A parte "para fora da tela" aparece inclinada.
 *
 * @param {object} op
 * @param {string|null} op.halo cor do círculo de fundo (frequência)
 * @param {boolean} op.destaque em ressonância (anel amarelo)
 * @param {boolean} op.cone mostra o cone da precessão
 * @param {number} op.opacidade
 */
export function desenharProton(ctx, cx, cy, L, alfa, fase, op = {}) {
  const ca = Math.cos(alfa);
  const sa = Math.sin(alfa);
  // projeção oblíqua: x da tela = direção de B0; y = parte transversal
  const vx = (ca + 0.35 * sa * Math.sin(fase)) * L;
  const vy = -sa * Math.cos(fase) * L;
  ctx.save();
  ctx.globalAlpha = op.opacidade ?? 1;
  if (op.halo) {
    ctx.beginPath();
    ctx.arc(cx, cy, L * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = op.halo;
    ctx.fill();
  }
  if (op.destaque) {
    ctx.beginPath();
    ctx.arc(cx, cy, L * 1.2, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fbc02d';
    ctx.stroke();
  }
  if (op.cone && sa > 0.05) {
    // o caminho da ponta N: uma elipse em torno do eixo de B0
    ctx.beginPath();
    ctx.ellipse(cx + ca * L, cy, 0.35 * sa * L, sa * L, 0, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(80, 80, 80, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // corpo do ímã: metade S (azul) e metade N (vermelha)
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, L * 0.28);
  ctx.strokeStyle = COR.sul;
  ctx.beginPath();
  ctx.moveTo(cx - vx, cy - vy);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  ctx.strokeStyle = COR.norte;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + vx * 0.72, cy + vy * 0.72);
  ctx.stroke();
  // ponta da seta (polo N)
  const comp = Math.hypot(vx, vy);
  if (comp > 2) {
    const ux = vx / comp;
    const uy = vy / comp;
    const p = Math.max(5, L * 0.45);
    const bx = cx + vx - ux * p;
    const by = cy + vy - uy * p;
    ctx.fillStyle = COR.norte;
    ctx.beginPath();
    ctx.moveTo(cx + vx, cy + vy);
    ctx.lineTo(bx - uy * p * 0.55, by + ux * p * 0.55);
    ctx.lineTo(bx + uy * p * 0.55, by - ux * p * 0.55);
    ctx.closePath();
    ctx.fill();
  }
  // o próton (bolinha no meio)
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2.5, L * 0.16), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#37474f';
  ctx.stroke();
  ctx.restore();
}

/** Seta do campo B1 do pulso de rádio: perpendicular a B0, oscilando. */
export function desenharB1(ctx, x, y, comprimento, fase) {
  const v = Math.cos(fase) * comprimento;
  ctx.save();
  if (Math.abs(v) > 4) seta(ctx, x, y, x, y - v, COR.b1, 3.5, 9);
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = COR.b1;
  ctx.fill();
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('B1', x, y + comprimento + 4);
  ctx.restore();
}

/** Bobina receptora (espiras vistas de lado), com o fio até o gráfico. */
export function desenharBobinaReceptora(ctx, r, paisagem, sinal) {
  ctx.save();
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.fillStyle = '#37474f';
  ctx.textBaseline = 'top';
  ctx.textAlign = paisagem ? 'left' : 'center';
  const titulo = paisagem ? 'Bobina receptora' : 'Bobina';
  ctx.fillText(titulo, paisagem ? r.x + 2 : r.x + r.w / 2, r.y);
  const cx = paisagem ? r.x + r.w / 2 : r.x + r.w / 2;
  const cy = r.y + 18 + (r.h - 18) / 2;
  const n = 5;
  const largura = paisagem ? Math.min(r.w * 0.6, 110) : r.w * 0.7;
  const alto = Math.min(r.h - 30, 44);
  // brilho do fio conforme a corrente induzida
  const forca = Math.min(1, Math.abs(sinal));
  ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const x = cx - largura / 2 + ((i + 0.5) * largura) / n;
    ctx.beginPath();
    ctx.ellipse(x, cy, largura / n / 2.2, alto / 2, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgb(${181 + 70 * forca}, ${101 + 60 * forca}, ${29})`;
    ctx.stroke();
  }
  // fio até o gráfico
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (paisagem) {
    ctx.moveTo(cx + largura / 2, cy);
    ctx.lineTo(r.x + r.w - 6, cy);
    ctx.lineTo(r.x + r.w - 6, r.y + r.h + 6);
  } else {
    ctx.moveTo(cx, cy + alto / 2);
    ctx.lineTo(cx, r.y + r.h - 4);
    ctx.lineTo(r.x + r.w + 10, r.y + r.h - 4);
  }
  ctx.stroke();
  ctx.restore();
}

/** Cor (hsl) de uma posição de −1 (azul, campo menor) a 1 (vermelho). */
export function corDaFrequencia(xi, alfa = 0.35) {
  const matiz = 230 - (xi + 1) * 115;
  return `hsla(${matiz}, 80%, 55%, ${alfa})`;
}
