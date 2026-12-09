/**
 * Gráfico simples de linhas no Canvas 2D (B × tempo e B × distância),
 * com escala linear ou logarítmica (log × log).
 */

const formato = (casas) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: 0 });

/**
 * Marcas "redondas" para um eixo linear de `min` a `max`
 * (passos de 1, 2 ou 5 × potência de 10), cerca de `alvo` marcas.
 */
export function marcasEixo(min, max, alvo = 5) {
  if (!(max > min)) return { passo: 1, marcas: [min] };
  const bruto = (max - min) / alvo;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  // o passo redondo mais próximo (um pouco menor vale: mais marcas)
  const passo = [1, 2, 5, 10].map((f) => f * potencia).find((p) => p >= bruto * 0.7);
  const marcas = [];
  const inicio = Math.ceil(min / passo - 1e-9) * passo;
  for (let v = inicio; v <= max + passo * 1e-9; v += passo) marcas.push(Math.abs(v) < passo * 1e-9 ? 0 : v);
  return { passo, marcas };
}

/** Marcas de um eixo logarítmico: as potências de 10 (e 2 e 5 se couber). */
export function marcasLog(min, max) {
  const lo = Math.floor(Math.log10(min));
  const hi = Math.ceil(Math.log10(max));
  const fatores = hi - lo <= 2 ? [1, 2, 5] : [1];
  const marcas = [];
  for (let e = lo; e <= hi; e++) {
    for (const f of fatores) {
      const v = f * 10 ** e;
      if (v >= min * (1 - 1e-9) && v <= max * (1 + 1e-9)) marcas.push(v);
    }
  }
  return marcas;
}

/** O ponto pode ser desenhado (valores finitos; positivos, se `log`)? */
const pontoValido = (p, log) =>
  p.y !== null && Number.isFinite(p.y) && Number.isFinite(p.x) && (!log || (p.x > 0 && p.y > 0));

/** Faixa [min, max] da coordenada `chave` dos pontos que serão desenhados. */
function faixa(series, chave, log) {
  let min = Infinity;
  let max = -Infinity;
  for (const s of series) {
    for (const p of s.pontos) {
      if (!pontoValido(p, log)) continue;
      const v = p[chave];
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  return min <= max ? { min, max } : null;
}

/** Texto curto de um número para as marcas dos eixos. */
function rotuloNumero(v, passo) {
  const casas = passo >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(passo)));
  return formato(casas).format(v);
}

/**
 * Desenha o gráfico.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} g
 * @param {number} g.largura
 * @param {number} g.altura
 * @param {Array<{nome:string, cor:string, pontos:Array<{x:number,y:number|null}>,
 *                tracejado?:boolean, pontinhos?:boolean}>} g.series
 * @param {string} g.rotuloX
 * @param {string} g.rotuloY
 * @param {boolean} [g.log] escala log × log
 * @param {boolean} [g.zeroY] o eixo y começa em zero (escala linear)
 * @param {string} [g.vazio] mensagem quando não há dados
 * @param {{min:number, max:number}} [g.faixaY] faixa fixa do eixo y
 * @param {{min:number, max:number}} [g.faixaX] faixa fixa do eixo x
 */
export function desenharGrafico(ctx, g) {
  const { largura, altura, series, rotuloX, rotuloY, log = false, zeroY = true } = g;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largura, altura);
  ctx.font = '11px Nunito, system-ui, sans-serif';
  ctx.fillStyle = '#333';

  const fx = g.faixaX ? { ...g.faixaX } : faixa(series, 'x', log);
  const fy = g.faixaY ? { ...g.faixaY } : faixa(series, 'y', log);
  if (!fx || !fy) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#666';
    ctx.font = '13px Nunito, system-ui, sans-serif';
    ctx.fillText(g.vazio ?? 'Sem dados ainda.', largura / 2, altura / 2);
    ctx.restore();
    return;
  }
  if (!log && zeroY) fy.min = Math.min(0, fy.min);
  if (fx.max === fx.min) fx.max = fx.min + (log ? fx.min : 1);
  if (fy.max === fy.min) {
    if (log) {
      fy.min /= 2;
      fy.max *= 2;
    } else fy.max = fy.min + 1;
  }
  if (!log && !g.faixaY) {
    // folga para a curva não encostar na borda (exceto no zero)
    const folga = (fy.max - fy.min) * 0.06;
    fy.max += folga;
    if (fy.min !== 0) fy.min -= folga;
  }

  const esq = 46;
  const dir = 10;
  const topo = 10;
  const baixo = 30;
  const w = largura - esq - dir;
  const h = altura - topo - baixo;
  const tx = log
    ? (v) => esq + ((Math.log10(v) - Math.log10(fx.min)) / (Math.log10(fx.max) - Math.log10(fx.min))) * w
    : (v) => esq + ((v - fx.min) / (fx.max - fx.min)) * w;
  const ty = log
    ? (v) => topo + h - ((Math.log10(v) - Math.log10(fy.min)) / (Math.log10(fy.max) - Math.log10(fy.min))) * h
    : (v) => topo + h - ((v - fy.min) / (fy.max - fy.min)) * h;

  // grade e marcas
  ctx.strokeStyle = '#e6e1d6';
  ctx.lineWidth = 1;
  const mx = log ? marcasLog(fx.min, fx.max).map((v) => ({ v, passo: v })) : comPasso(marcasEixo(fx.min, fx.max, Math.max(2, Math.round(w / 70))));
  const my = log ? marcasLog(fy.min, fy.max).map((v) => ({ v, passo: v })) : comPasso(marcasEixo(fy.min, fy.max, Math.max(2, Math.round(h / 28))));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const { v, passo } of mx) {
    const x = tx(v);
    ctx.beginPath();
    ctx.moveTo(x, topo);
    ctx.lineTo(x, topo + h);
    ctx.stroke();
    ctx.fillText(rotuloNumero(v, passo), x, topo + h + 3);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const { v, passo } of my) {
    const y = ty(v);
    ctx.beginPath();
    ctx.moveTo(esq, y);
    ctx.lineTo(esq + w, y);
    ctx.stroke();
    ctx.fillText(rotuloNumero(v, passo), esq - 4, y);
  }
  ctx.strokeStyle = '#888';
  ctx.strokeRect(esq, topo, w, h);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(rotuloX, esq + w, altura - 1);
  ctx.textAlign = 'left';
  ctx.fillText(rotuloY, 2, altura - 1);

  // curvas
  ctx.beginPath();
  ctx.rect(esq, topo, w, h);
  ctx.clip();
  for (const s of series) {
    ctx.strokeStyle = s.cor;
    ctx.fillStyle = s.cor;
    ctx.lineWidth = s.tracejado ? 1.5 : 2;
    ctx.setLineDash(s.tracejado ? [6, 4] : []);
    // poucos pontos por pixel: pula pontos quando a série é muito longa
    const salto = Math.max(1, Math.floor(s.pontos.length / (w * 2)));
    let aberto = false;
    ctx.beginPath();
    for (let i = 0; i < s.pontos.length; i += salto) {
      const p = s.pontos[i];
      if (!pontoValido(p, log)) {
        aberto = false;
        continue;
      }
      const x = tx(p.x);
      const y = ty(p.y);
      if (s.pontinhos) {
        ctx.moveTo(x + 1.8, y);
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      } else if (aberto) ctx.lineTo(x, y);
      else {
        ctx.moveTo(x, y);
        aberto = true;
      }
    }
    if (s.pontinhos) ctx.fill();
    else ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // legenda
  ctx.save();
  ctx.font = '11px Nunito, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  let y = topo + 9;
  for (const s of series) {
    if (!s.nome) continue;
    const tw = ctx.measureText(s.nome).width;
    const x = esq + w - tw - 26;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x - 3, y - 7, tw + 28, 14);
    ctx.strokeStyle = s.cor;
    ctx.lineWidth = 2;
    ctx.setLineDash(s.tracejado ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 18, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#222';
    ctx.textAlign = 'left';
    ctx.fillText(s.nome, x + 22, y);
    y += 15;
  }
  ctx.restore();
}

function comPasso({ passo, marcas }) {
  return marcas.map((v) => ({ v, passo }));
}
