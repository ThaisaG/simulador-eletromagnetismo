/**
 * "Como é calculado?": o campo na ponta da sonda, fonte por fonte.
 *
 * Cada fonte (ímã, fio, espira, solenoide, Terra) é calculada sozinha, com
 * as mesmas funções da simulação (fisica.js e biot-savart.js). O total é a
 * soma das parcelas, NA MESMA ORDEM da tabela; o visor do gaussímetro usa
 * exatamente esse total (ver `medirNaSonda`), por isso a tabela e o visor
 * sempre mostram os mesmos números.
 *
 * Convenção dos eixos mostrada ao estudante: x para a direita, y para
 * cima. Internamente (como no canvas), y cresce para baixo; por isso o
 * sinal de y é trocado aqui, antes de mostrar. Com fios deitados, há também
 * Bz, perpendicular à tela: positivo SAINDO da tela (⊙), o que completa os
 * eixos da mão direita (internamente, z entra na tela; o sinal é trocado).
 */
import { campoTotal } from './fisica.js';
import { ehCorrente, montarFontes, nomeDaFonte } from './fontes.js';
import { ehPedaco } from './imas.js';
import { EIXOS_VISOR, UNIDADES, formatarCampo, leituraNosEixos } from './medidas.js';

const T_PARA_UT = 1e6;

/** Cores das fontes (tabela e setas do diagrama), na ordem em que aparecem. */
export const CORES_FONTES = [
  '#d81b60',
  '#1e88e5',
  '#2e7d32',
  '#ef6c00',
  '#8e24aa',
  '#00838f',
  '#c0ca33',
  '#6d4c41',
  '#3949ab',
  '#f4511e',
  '#00897b',
  '#5e35b1',
];
export const COR_TERRA = '#827717';
export const COR_TOTAL = '#111111';

/** Nomes das fontes, numerados quando há mais de uma do mesmo tipo. */
export function nomesDasFontes(objetos) {
  const total = new Map();
  for (const o of objetos) total.set(o.tipo, (total.get(o.tipo) ?? 0) + 1);
  const contagem = new Map();
  return objetos.map((o) => {
    const n = (contagem.get(o.tipo) ?? 0) + 1;
    contagem.set(o.tipo, n);
    const base = ehPedaco(o) ? 'Pedaço de ímã' : nomeDaFonte(o);
    return total.get(o.tipo) > 1 ? `${base} ${n}` : base;
  });
}

/**
 * Separa as fontes para o cálculo passo a passo, na ordem da tabela: os
 * objetos (ímãs e correntes) na ordem da cena e, por último, a Terra
 * (`terra` = {bx, by} em T, eixos internos; null se não entra na medida).
 */
export function separarFontes(objetos, terra = null) {
  const nomes = nomesDasFontes(objetos);
  const lista = objetos.map((o, k) => ({
    nome: nomes[k],
    cor: CORES_FONTES[k % CORES_FONTES.length],
    tipo: o.tipo,
    centro: { x: o.x, y: o.y },
    fontes: montarFontes([o]),
  }));
  if (terra) {
    lista.push({
      nome: 'Campo da Terra',
      cor: COR_TERRA,
      tipo: 'terra',
      centro: null,
      fontes: { dipolos: [], uniforme: terra },
    });
  }
  return lista;
}

/**
 * Campo de cada fonte no ponto (x, y) e a soma, em tesla, com a convenção
 * x para a direita e y para CIMA. `distancia`: do centro da fonte até o
 * ponto (m), ou null (Terra).
 */
export function decomporCampo(separadas, x, y) {
  const parcelas = [];
  let bx = 0;
  let by = 0;
  let bz = 0;
  // só com fios deitados o campo sai do plano da tela
  const comBz = separadas.some((s) => s.tipo === 'fioDeitado');
  for (const s of separadas) {
    const c = campoTotal(s.fontes, x, y);
    const p = {
      nome: s.nome,
      cor: s.cor,
      tipo: s.tipo,
      distancia: s.centro ? Math.hypot(x - s.centro.x, y - s.centro.y) : null,
      bx: c.bx,
      by: -c.by, // y para cima
    };
    if (comBz) {
      p.bz = c.bz ? -c.bz : 0; // z saindo da tela
      bz += p.bz;
    }
    parcelas.push(p);
    bx += p.bx;
    by += p.by;
  }
  return { parcelas, total: comBz ? { bx, by, bz } : { bx, by } };
}

/**
 * Medida completa na ponta da sonda: parcelas, total e a leitura do visor
 * (µT, nos eixos escolhidos: 'tela' ou 'sonda'), calculada a partir desse
 * mesmo total. Trocar o sinal de todas as parcelas e somar dá exatamente o
 * oposto da soma, então voltar aos eixos internos (y para baixo) não muda
 * nenhum bit: nos eixos da tela, o visor é exatamente o total da tabela.
 */
export function medirNaSonda(separadas, x, y, angulo, eixos = 'tela') {
  const d = decomporCampo(separadas, x, y);
  const interno = { bx: d.total.bx, by: -d.total.by };
  if (d.total.bz !== undefined) interno.bz = -d.total.bz;
  const leitura = leituraNosEixos(interno, angulo, eixos);
  return { ...d, leitura };
}

const formatoCm = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatoGraus = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Só o número de um campo formatado ("-12,3 µT" → "-12,3"). */
const numero = (microtesla, unidade) => formatarCampo(microtesla, unidade).split(' ')[0];
const entreParenteses = (t) => (t.startsWith('-') ? `(${t})` : t);
const graus = (rad) => `${formatoGraus.format((rad * 180) / Math.PI).replace(/^-(?=[0,]+$)/, '')}°`;

/** A sonda está de pé (ponta para cima)? Então os eixos dela são x e y. */
export const sondaDePe = (angulo) => Math.abs(Math.sin(angulo)) < 1e-9 && Math.cos(angulo) > 0;

/**
 * Textos do passo a passo para mostrar no painel, na unidade do visor.
 * Os valores do visor (`visor`) são formatados exatamente como no
 * mostrador do gaussímetro.
 */
export function textosDoCalculo(medida, unidade, angulo, eixos = 'tela') {
  const f = (t) => formatarCampo(t * T_PARA_UT, unidade);
  const simbolo = UNIDADES[unidade].simbolo;
  const linhas = medida.parcelas.map((p) => ({
    nome: p.nome,
    cor: p.cor,
    distancia: p.distancia === null ? '—' : `${formatoCm.format(p.distancia * 100)} cm`,
    bx: f(p.bx),
    by: f(p.by),
    ...(p.bz !== undefined && { bz: f(p.bz) }),
  }));
  const { total, leitura } = medida;
  const temBz = total.bz !== undefined;
  const nbx = numero(total.bx * T_PARA_UT, unidade);
  const nby = numero(total.by * T_PARA_UT, unidade);
  const visor = {
    bx: formatarCampo(leitura.bx, unidade),
    by: formatarCampo(leitura.by, unidade),
    ...(temBz && { bz: formatarCampo(leitura.bz, unidade) }),
    b: formatarCampo(leitura.b, unidade),
  };
  const nulo = total.bx === 0 && total.by === 0;
  const modulo = temBz
    ? `|B| = √(Bx² + By² + Bz²) = √(${entreParenteses(nbx)}² + ${entreParenteses(nby)}² + ${entreParenteses(numero(total.bz * T_PARA_UT, unidade))}²) ${simbolo} = ${visor.b}`
    : `|B| = √(Bx² + By²) = √(${entreParenteses(nbx)}² + ${entreParenteses(nby)}²) ${simbolo} = ${visor.b}`;
  // ponta da sonda: (sen a, −cos a) nos eixos internos → ângulo φ = 90° − a
  let phi = Math.PI / 2 - angulo;
  phi = Math.atan2(Math.sin(phi), Math.cos(phi));
  return {
    linhas,
    total: { bx: f(total.bx), by: f(total.by), ...(temBz && { bz: f(total.bz) }) },
    temBz,
    modulo,
    direcao: nulo
      ? temBz && total.bz !== 0
        ? 'Sem componente no plano da tela: o campo é só perpendicular a ela.'
        : 'Campo nulo: não há direção.'
      : `θ = ${graus(Math.atan2(total.by, total.bx))} (a partir do eixo x, no sentido anti-horário${temBz ? ', só a parte no plano da tela' : ''})`,
    // conversão para os eixos da sonda: só com eles escolhidos e a sonda girada
    sonda: eixos === 'sonda' && !sondaDePe(angulo) ? { phi: graus(phi) } : null,
    eixos: `${EIXOS_VISOR[eixos].nome} (${EIXOS_VISOR[eixos].descricao})`,
    visor,
  };
}
