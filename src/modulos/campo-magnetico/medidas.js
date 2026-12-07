/**
 * Medidas do "celular virtual" (magnetômetro), como no aplicativo phyphox:
 *  - leitura de Bx, By e |B| nos eixos do próprio celular;
 *  - medida de |B| ao longo de uma linha (gráfico B × distância), com a
 *    curva teórica dos "dipolos ideais" (B ∝ 1/r³) e dos fios (B ∝ 1/r);
 *  - arquivos CSV: gerar (exportar) e ler (importar, inclusive do phyphox).
 *
 * Unidades das medidas: campo em µT e distância em cm (como na tela).
 */
import { campoTotal } from './fisica.js';
import { dentroDaFonte, ehCorrente, montarFontes } from './fontes.js';
import { dipolosDoIma, polosDoIma } from './imas.js';
import { ESPIRA, SOLENOIDE } from './correntes.js';

const T_PARA_UT = 1e6;

/**
 * Leitura do magnetômetro de um celular girado de `angulo` (rad) na tela.
 * Como no celular de verdade: x aponta para a direita do aparelho e y para
 * o alto dele (para a parte de cima da tela do celular).
 *
 * @param {{bx:number, by:number}} campo campo no ponto, eixos da tela (T)
 * @param {number} angulo giro do celular (0 = em pé, com o alto para cima)
 * @returns {{bx:number, by:number, b:number}} em µT
 */
export function leituraDoCelular(campo, angulo) {
  const c = Math.cos(angulo);
  const s = Math.sin(angulo);
  // na tela, y cresce para baixo; o "alto" do celular é (sen a, −cos a)
  const bx = (campo.bx * c + campo.by * s) * T_PARA_UT;
  const by = (campo.bx * s - campo.by * c) * T_PARA_UT;
  return { bx, by, b: Math.hypot(bx, by) };
}

/**
 * "Dipolo ideal" equivalente a cada fonte, para a curva teórica:
 *  - ímãs, espiras e solenoides: um dipolo pontual no centro
 *    (B ∝ 1/r³, a fórmula dos livros);
 *  - fio: o fio reto e infinito (B = μ0·I/2πr, já exato).
 * Devolve { dipolos: [{x, y, mx, my}], fios: [{x, y, i, raio}] }.
 */
export function fontesTeoricas(objetos, uniforme = null) {
  const dipolos = [];
  const fios = [];
  for (const o of objetos) {
    if (o.tipo === 'fio') {
      fios.push({ x: o.x, y: o.y, i: o.sentido * o.corrente, raio: 0 });
    } else if (ehCorrente(o.tipo)) {
      // momento magnético de N voltas: m = N·I·área
      const raio = o.tipo === 'espira' ? ESPIRA.raio : SOLENOIDE.raio;
      const m = o.sentido * o.voltas * o.corrente * Math.PI * raio * raio;
      dipolos.push({ x: o.x, y: o.y, mx: m * Math.cos(o.angulo), my: m * Math.sin(o.angulo) });
    } else if (o.tipo === 'ferradura') {
      // dois polos (+q e −q) vistos de longe: dipolo m = Σ q·r, no meio deles
      const polos = polosDoIma(o);
      const cx = polos.reduce((s, p) => s + p.x, 0) / polos.length;
      const cy = polos.reduce((s, p) => s + p.y, 0) / polos.length;
      let mx = 0;
      let my = 0;
      for (const p of polos) {
        mx += p.q * (p.x - cx);
        my += p.q * (p.y - cy);
      }
      dipolos.push({ x: cx, y: cy, mx, my });
    } else {
      dipolos.push(...dipolosDoIma(o));
    }
  }
  return { dipolos, polos: [], fios, espiras: [], solenoides: [], uniforme };
}

/**
 * Mede o campo ao longo do segmento de A até B, em `n` pontos.
 *
 * @param {Array} objetos ímãs e correntes
 * @param {{x:number,y:number}} a início da linha (m)
 * @param {{x:number,y:number}} b fim da linha (m)
 * @param {object} [opcoes]
 * @param {{bx:number,by:number}|null} [opcoes.terra] campo da Terra incluído (T)
 * @param {number} [opcoes.n] número de pontos
 * @returns {Array<{d:number, b:number|null, bTeorico:number|null}>}
 *   d = distância a partir de A (cm); b = |B| simulado (µT);
 *   bTeorico = |B| dos dipolos ideais (µT). null dentro de ímãs ou fios.
 */
export function medirAoLongoDaLinha(objetos, a, b, opcoes = {}) {
  const { terra = null, n = 200 } = opcoes;
  const simulado = montarFontes(objetos, terra);
  const teorico = fontesTeoricas(objetos, terra);
  const comprimento = Math.hypot(b.x - a.x, b.y - a.y);
  const pontos = [];
  for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0 : k / (n - 1);
    const x = a.x + t * (b.x - a.x);
    const y = a.y + t * (b.y - a.y);
    const d = t * comprimento * 100;
    if (objetos.some((o) => dentroDaFonte(o, x, y))) {
      pontos.push({ d, b: null, bTeorico: null });
      continue;
    }
    const bs = campoTotal(simulado, x, y);
    const bt = campoTotal(teorico, x, y);
    const btMod = Math.hypot(bt.bx, bt.by) * T_PARA_UT;
    pontos.push({
      d,
      b: Math.hypot(bs.bx, bs.by) * T_PARA_UT,
      bTeorico: Number.isFinite(btMod) ? btMod : null,
    });
  }
  return pontos;
}

/**
 * Inclinação da reta no gráfico log × log (expoente da lei de potência):
 * se y = k·x^p, devolve p. Usa só os pontos com x > 0 e y > 0.
 * Ex.: para B ∝ 1/r³, a inclinação é −3.
 */
export function inclinacaoLogLog(xs, ys) {
  let n = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!(x > 0 && y > 0)) continue;
    const lx = Math.log(x);
    const ly = Math.log(y);
    n++;
    sx += lx;
    sy += ly;
    sxx += lx * lx;
    sxy += lx * ly;
  }
  const den = n * sxx - sx * sx;
  if (n < 2 || den === 0) return NaN;
  return (n * sxy - sx * sy) / den;
}

// ---------------------------------------------------------------- CSV

/** Formata um número para CSV no padrão brasileiro (vírgula decimal). */
function numeroCsv(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '';
  return String(Number(v.toPrecision(7))).replace('.', ',');
}

/**
 * Gera o texto de um arquivo CSV no formato brasileiro: colunas separadas
 * por ponto e vírgula e vírgula decimal (abre direto no Excel e no
 * LibreOffice em português). O phyphox oferece esse mesmo formato.
 *
 * @param {string[]} cabecalho nomes das colunas
 * @param {Array<Array<number|null>>} linhas
 */
export function gerarCsv(cabecalho, linhas) {
  const cab = cabecalho.map((c) => `"${c}"`).join(';');
  return [cab, ...linhas.map((l) => l.map(numeroCsv).join(';'))].join('\r\n') + '\r\n';
}

/** Cabeçalho do CSV de B × tempo: as mesmas colunas do phyphox. */
export const CABECALHO_TEMPO = [
  'Tempo (s)',
  'Campo magnético x (µT)',
  'Campo magnético y (µT)',
  'Campo magnético z (µT)',
  'Campo absoluto (µT)',
];

/** Cabeçalho do CSV de B × distância. */
export const CABECALHO_DISTANCIA = [
  'Distância (cm)',
  'Campo absoluto simulado (µT)',
  'Campo absoluto teórico (µT)',
];

/** CSV de uma série B × tempo: amostras { t, bx, by, b }. */
export function csvTempo(amostras) {
  return gerarCsv(
    CABECALHO_TEMPO,
    amostras.map((a) => [a.t, a.bx, a.by, 0, a.b]),
  );
}

/** CSV de uma medida B × distância: pontos { d, b, bTeorico }. */
export function csvDistancia(pontos) {
  return gerarCsv(
    CABECALHO_DISTANCIA,
    pontos.map((p) => [p.d, p.b, p.bTeorico]),
  );
}

/** Separa uma linha de CSV (aceita campos entre aspas). */
function separar(linha, separador) {
  const campos = [];
  let atual = '';
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      if (aspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else aspas = !aspas;
    } else if (ch === separador && !aspas) {
      campos.push(atual.trim());
      atual = '';
    } else atual += ch;
  }
  campos.push(atual.trim());
  return campos;
}

/** Descobre o separador olhando a primeira linha. */
function descobrirSeparador(linha) {
  const conta = (c) => separar(linha, c).length - 1;
  if (conta('\t') > 0) return '\t';
  if (conta(';') > 0) return ';';
  return ',';
}

/** Qual grandeza está numa coluna, pelo nome. */
function tipoDaColuna(nome) {
  const n = nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (n.includes('dist')) return 'd';
  if (n.includes('tempo') || n.includes('time')) return 't';
  if (n.includes('teoric') || n.includes('theor')) return 'teorico';
  if (n.includes('abs') || n.includes('|b|') || n.includes('modulo') || n.includes('total')) return 'b';
  if (/(^|[^a-z])b?x([^a-z]|$)/.test(n)) return 'bx';
  if (/(^|[^a-z])b?y([^a-z]|$)/.test(n)) return 'by';
  if (/(^|[^a-z])b?z([^a-z]|$)/.test(n)) return 'bz';
  return null;
}

/**
 * Lê um arquivo CSV de campo magnético: exportado pelo phyphox
 * (experimento "Magnetômetro") ou por este simulador.
 * Aceita vírgula, ponto e vírgula ou tabulação como separador, e ponto ou
 * vírgula decimal.
 *
 * @param {string} texto conteúdo do arquivo
 * @returns {{tipo:'tempo'|'distancia', x:number[], b:number[],
 *            bx:number[]|null, by:number[]|null, bz:number[]|null}}
 *   x = tempo (s) ou distância (cm); campos em µT.
 */
export function lerCsv(texto) {
  const linhas = texto
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '');
  if (linhas.length === 0) throw new Error('O arquivo está vazio.');
  const separador = descobrirSeparador(linhas[0]);
  const virgulaDecimal = separador !== ',';
  const numero = (s) => {
    const limpo = virgulaDecimal ? s.replace(',', '.') : s;
    return limpo === '' ? NaN : Number(limpo);
  };

  const primeira = separar(linhas[0], separador);
  const temCabecalho = primeira.some((c) => c !== '' && Number.isNaN(numero(c)));
  // sem cabeçalho: a ordem das colunas do phyphox (t, x, y, z, |B|)
  let tipos = ['t', 'bx', 'by', 'bz', 'b'];
  if (temCabecalho) {
    tipos = primeira.map(tipoDaColuna);
    linhas.shift();
    // colunas sem nome reconhecido: a primeira é o eixo x do gráfico
    if (!tipos.includes('t') && !tipos.includes('d')) tipos[0] = 't';
  }
  const col = (nome) => tipos.indexOf(nome);
  const iX = col('d') >= 0 ? col('d') : col('t');
  const tipo = col('d') >= 0 ? 'distancia' : 'tempo';
  const iB = col('b');
  const iBx = col('bx');
  const iBy = col('by');
  const iBz = col('bz');
  if (iB < 0 && iBx < 0 && iBy < 0) {
    throw new Error('Não encontrei colunas de campo magnético neste arquivo.');
  }

  const saida = {
    tipo,
    x: [],
    b: [],
    bx: iBx >= 0 ? [] : null,
    by: iBy >= 0 ? [] : null,
    bz: iBz >= 0 ? [] : null,
  };
  for (const linha of linhas) {
    const c = separar(linha, separador).map(numero);
    const x = c[iX];
    const bx = iBx >= 0 ? c[iBx] : 0;
    const by = iBy >= 0 ? c[iBy] : 0;
    const bz = iBz >= 0 ? c[iBz] : 0;
    const b = iB >= 0 ? c[iB] : Math.hypot(bx, by, bz);
    if (!Number.isFinite(x) || !Number.isFinite(b)) continue;
    saida.x.push(x);
    saida.b.push(b);
    if (saida.bx) saida.bx.push(bx);
    if (saida.by) saida.by.push(by);
    if (saida.bz) saida.bz.push(bz);
  }
  if (saida.x.length === 0) throw new Error('Não encontrei medidas (números) neste arquivo.');
  return saida;
}
