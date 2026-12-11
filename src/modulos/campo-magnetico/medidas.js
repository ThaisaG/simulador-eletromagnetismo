/**
 * Medidas do gaussímetro virtual (sonda com sensor Hall na ponta):
 *  - leitura de Bx, By e |B| nos eixos da tela (padrão) ou da sonda;
 *  - unidades: µT, mT e G (gauss);
 *  - medida de |B| ao longo de uma linha (gráfico B × distância), com a
 *    curva teórica dos "dipolos ideais" (B ∝ 1/r³) e dos fios (B ∝ 1/r);
 *  - arquivos CSV: gerar (exportar) e ler (importar, inclusive do phyphox).
 *
 * Unidades internas das medidas: campo em µT e distância em cm (como na tela).
 */
import { campoTotal } from './fisica.js';
import { dentroDaFonte, ehCorrente, montarFontes } from './fontes.js';
import { dipolosDoIma, polosDoIma } from './imas.js';
import { ESPIRA, SOLENOIDE } from './correntes.js';

const T_PARA_UT = 1e6;

/**
 * Unidades do mostrador do gaussímetro. `fator` converte µT na unidade:
 * 1 mT = 1000 µT; 1 G = 100 µT (e 1 T = 10 000 G).
 */
export const UNIDADES = {
  uT: { simbolo: 'µT', nome: 'microtesla', fator: 1, casasMax: 2 },
  mT: { simbolo: 'mT', nome: 'militesla', fator: 1e-3, casasMax: 5 },
  G: { simbolo: 'G', nome: 'gauss', fator: 1e-2, casasMax: 4 },
};

/** Converte um campo em µT para a unidade escolhida ('uT', 'mT' ou 'G'). */
export function converterCampo(microtesla, unidade) {
  return microtesla * UNIDADES[unidade].fator;
}

const formatos = new Map();
/** Campo (em µT) escrito na unidade escolhida, com 3 algarismos
 *  significativos e vírgula decimal. Ex.: 345 µT = "0,345 mT" = "3,45 G".
 *  A menor divisão do mostrador é 0,01 µT (= 0,00001 mT = 0,0001 G). */
export function formatarCampo(microtesla, unidade) {
  const { casasMax } = UNIDADES[unidade];
  let v = converterCampo(microtesla, unidade);
  if (Math.abs(v) < 0.5 * 10 ** -casasMax) v = 0;
  const a = Math.abs(v);
  const casas = a === 0 ? 0 : Math.max(0, Math.min(casasMax, 2 - Math.floor(Math.log10(a))));
  if (!formatos.has(casas)) {
    formatos.set(casas, new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }));
  }
  // −0 aparece como 0
  const texto = formatos.get(casas).format(v).replace(/^-(?=[0,]+$)/, '');
  return `${texto} ${UNIDADES[unidade].simbolo}`;
}

/**
 * Leitura do gaussímetro, com a sonda girada de `angulo` (rad) na tela.
 * y aponta ao longo da haste, para a ponta (onde fica o sensor Hall); x é
 * perpendicular à haste, para a direita de quem olha para a ponta.
 *
 * @param {{bx:number, by:number}} campo campo no ponto, eixos da tela (T)
 * @param {number} angulo giro da sonda (0 = ponta para cima na tela)
 * @returns {{bx:number, by:number, b:number}} em µT
 */
export function leituraDaSonda(campo, angulo) {
  const c = Math.cos(angulo);
  const s = Math.sin(angulo);
  // na tela, y cresce para baixo; a direção da ponta é (sen a, −cos a)
  const bx = (campo.bx * c + campo.by * s) * T_PARA_UT;
  const by = (campo.bx * s - campo.by * c) * T_PARA_UT;
  return { bx, by, b: Math.hypot(bx, by) };
}

/**
 * Eixos em que o visor mostra Bx e By:
 *  - 'tela': x para a direita e y para cima, como nos livros (padrão);
 *  - 'sonda': x perpendicular à haste e y ao longo da haste, para a ponta
 *    (como um sensor real, que mede em relação à própria orientação).
 */
export const EIXOS_VISOR = {
  tela: {
    nome: 'da tela',
    descricao: 'x para a direita, y para cima',
  },
  sonda: {
    nome: 'da sonda',
    descricao: 'x perpendicular à haste, y ao longo da haste, para a ponta',
  },
};

/**
 * Leitura do gaussímetro nos eixos escolhidos (µT).
 * @param {{bx:number, by:number}} campo campo no ponto, eixos internos da
 *   tela (y para baixo), em T
 * @param {number} angulo giro da sonda (só conta nos eixos da sonda)
 * @param {'tela'|'sonda'} eixos
 */
export function leituraNosEixos(campo, angulo, eixos = 'tela') {
  let leitura;
  if (eixos === 'sonda') leitura = leituraDaSonda(campo, angulo);
  else {
    const bx = campo.bx * T_PARA_UT;
    const by = -campo.by * T_PARA_UT; // y para cima
    leitura = { bx, by, b: Math.hypot(bx, by) };
  }
  return comBz(leitura, campo);
}

/**
 * Com fios deitados, o campo tem também a componente perpendicular à tela.
 * O visor mostra Bz positivo SAINDO da tela (⊙): com x para a direita e y
 * para cima, z sai da tela (eixos da mão direita). Girar a sonda no plano
 * da tela não muda Bz. |B| passa a ser √(Bx² + By² + Bz²).
 * `campo.bz` vem dos eixos internos (z entrando na tela).
 */
function comBz(leitura, campo) {
  if (campo.bz === undefined) return leitura;
  const bz = -campo.bz * T_PARA_UT;
  return { ...leitura, bz, b: Math.hypot(leitura.bx, leitura.by, bz) };
}

/**
 * "Dipolo ideal" equivalente a cada fonte, para a curva teórica:
 *  - ímãs, espiras e solenoides: um dipolo pontual no centro
 *    (B ∝ 1/r³, a fórmula dos livros);
 *  - fio: o fio reto e infinito (B = μ0·I/2πr, já exato);
 *  - fio deitado: o próprio segmento (o resultado de Biot–Savart já é exato).
 * Devolve { dipolos: [{x, y, mx, my}], fios: [{x, y, i, raio}], fiosDeitados }.
 */
export function fontesTeoricas(objetos, uniforme = null) {
  const dipolos = [];
  const fios = [];
  const fiosDeitados = [];
  for (const o of objetos) {
    if (o.tipo === 'fio') {
      fios.push({ x: o.x, y: o.y, i: o.sentido * o.corrente, raio: 0 });
    } else if (o.tipo === 'fioDeitado') {
      fiosDeitados.push(...montarFontes([o]).fiosDeitados);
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
  return { dipolos, polos: [], fios, espiras: [], solenoides: [], fiosDeitados, uniforme };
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
    // |B| em 3D (com fios deitados, o campo tem a componente perpendicular à tela)
    const btMod = Math.hypot(bt.bx, bt.by, bt.bz ?? 0) * T_PARA_UT;
    pontos.push({
      d,
      b: Math.hypot(bs.bx, bs.by, bs.bz ?? 0) * T_PARA_UT,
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
export function cabecalhoTempo(unidade = 'uT') {
  const u = UNIDADES[unidade].simbolo;
  return [
    'Tempo (s)',
    `Campo magnético x (${u})`,
    `Campo magnético y (${u})`,
    `Campo magnético z (${u})`,
    `Campo absoluto (${u})`,
  ];
}

/** Cabeçalho do CSV de B × distância. */
export function cabecalhoDistancia(unidade = 'uT') {
  const u = UNIDADES[unidade].simbolo;
  return ['Distância (cm)', `Campo absoluto simulado (${u})`, `Campo absoluto teórico (${u})`];
}

export const CABECALHO_TEMPO = cabecalhoTempo();
export const CABECALHO_DISTANCIA = cabecalhoDistancia();

/** CSV de uma série B × tempo: amostras { t, bx, by, b } (em µT),
 *  escrito na unidade escolhida. */
export function csvTempo(amostras, unidade = 'uT') {
  const f = UNIDADES[unidade].fator;
  return gerarCsv(
    cabecalhoTempo(unidade),
    amostras.map((a) => [a.t, a.bx * f, a.by * f, 0, a.b * f]),
  );
}

/** CSV de uma medida B × distância: pontos { d, b, bTeorico } (em µT),
 *  escrito na unidade escolhida. */
export function csvDistancia(pontos, unidade = 'uT') {
  const f = UNIDADES[unidade].fator;
  const vezes = (v) => (v === null ? null : v * f);
  return gerarCsv(
    cabecalhoDistancia(unidade),
    pontos.map((p) => [p.d, vezes(p.b), vezes(p.bTeorico)]),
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

/** Nome da coluna simplificado: minúsculo e sem acentos. */
const simplificar = (nome) =>
  nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * Fator que converte a unidade da coluna em µT, pelo que está entre
 * parênteses ou colchetes no nome. Sem unidade: µT (como no phyphox).
 */
function fatorDaColuna(nome) {
  const m = /[([]\s*([^)\]]+?)\s*[)\]]/.exec(nome);
  const u = (m ? m[1] : '').replace(/\s/g, '');
  if (/^(µt|μt|ut|microtesla)$/i.test(u)) return 1;
  if (/^(mt|militesla)$/i.test(u) && u !== 'MT') return 1e3;
  if (/^(g|gauss)$/i.test(u)) return 100;
  if (/^(mg|miligauss)$/i.test(u) && u !== 'MG') return 0.1;
  if (/^(nt|nanotesla)$/i.test(u)) return 1e-3;
  if (/^(t|tesla)$/i.test(u)) return 1e6;
  return 1;
}

/** Qual grandeza está numa coluna, pelo nome. */
function tipoDaColuna(nome) {
  const n = simplificar(nome);
  if (n.includes('dist')) return 'd';
  if (n.includes('tempo') || n.includes('time')) return 't';
  if (n.includes('teoric') || n.includes('theor')) return 'teorico';
  if (n.includes('abs') || n.includes('|b|') || n.includes('modulo') || n.includes('total')) return 'b';
  if (/(^|[^a-z])b?x([^a-z]|$)/.test(n)) return 'bx';
  if (/(^|[^a-z])b?y([^a-z]|$)/.test(n)) return 'by';
  if (/(^|[^a-z])b?z([^a-z]|$)/.test(n)) return 'bz';
  // "B (gauss)", "Campo (mT)"...: sem eixo, é a intensidade do campo
  const semUnidade = n.replace(/[([].*$/, '').trim();
  if (semUnidade === 'b' || /campo|field|magnet|gauss|tesla/.test(n)) return 'b';
  return null;
}

/**
 * Lê um arquivo CSV de campo magnético: exportado pelo phyphox
 * (experimento "Magnetômetro") ou por este simulador.
 * Aceita vírgula, ponto e vírgula ou tabulação como separador, e ponto ou
 * vírgula decimal.
 *
 * @param {string} texto conteúdo do arquivo
 * As colunas de campo podem estar em µT, mT, G (gauss) ou T: a unidade
 * entre parênteses no nome da coluna é convertida para µT.
 *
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
  let fatores = tipos.map(() => 1);
  if (temCabecalho) {
    tipos = primeira.map(tipoDaColuna);
    fatores = primeira.map(fatorDaColuna);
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
    const c = separar(linha, separador).map((v, i) =>
      i === iX ? numero(v) : numero(v) * (fatores[i] ?? 1),
    );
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
