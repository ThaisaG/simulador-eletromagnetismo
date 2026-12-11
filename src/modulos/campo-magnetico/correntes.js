/**
 * Fontes de campo com corrente elétrica: fio, espira e solenoide.
 *
 * Cada uma é descrita por { tipo, x, y, angulo, corrente, sentido, voltas }:
 *  - (x, y): centro, em metros;
 *  - corrente: intensidade da corrente, em ampères (sempre positiva);
 *  - sentido: +1 ou −1;
 *      fio            → +1 = corrente saindo da tela (⊙); −1 = entrando (⊗);
 *      espira/solenoide → +1 = o campo dentro aponta no sentido de `angulo`;
 *  - angulo: direção do eixo da espira ou do solenoide (rad);
 *  - voltas: número de voltas do fio (espira e solenoide).
 *
 * A tela mostra um "corte" pelo meio: o fio atravessa a tela; a espira e o
 * solenoide ficam de pé, perpendiculares à tela, e vemos onde o fio deles
 * fura o plano da tela (⊙ de um lado, ⊗ do outro).
 *
 * O fio deitado (fioDeitado) é diferente: é um segmento reto paralelo à
 * tela, a uma pequena altura acima da mesa (onde ficam as bússolas), como
 * no experimento de Oersted. Tem ainda:
 *  - comprimento e altura, em metros;
 *  - angulo: direção da corrente quando sentido = +1;
 *  - ligado: false = sem corrente (o botão Desligar do experimento).
 */
import { paraLocal, paraMundo } from './imas.js';

export const TIPOS_CORRENTE = {
  fio: { nome: 'Fio', nomeCompleto: 'Fio com corrente', voltas: null },
  espira: { nome: 'Espira', nomeCompleto: 'Espira', voltas: { min: 1, max: 20, padrao: 5 } },
  solenoide: {
    nome: 'Solenoide',
    nomeCompleto: 'Solenoide',
    voltas: { min: 5, max: 40, padrao: 20 },
  },
  fioDeitado: { nome: 'Fio deitado', nomeCompleto: 'Fio deitado na mesa', voltas: null },
};

/** Faixa da corrente (A). */
export const CORRENTE = { min: 0.5, max: 10, passo: 0.5, padrao: 5 };

/** Dimensões, em metros. */
export const FIO = { raio: 0.005 };
export const ESPIRA = { raio: 0.03, raioFio: 0.004 };
export const SOLENOIDE = { comprimento: 0.1, raio: 0.02, espessura: 0.006 };
/** Fio deitado: comprimento e altura acima da mesa (m) e espessura do desenho (m). */
export const FIO_DEITADO = {
  comprimento: { min: 0.04, max: 0.28, passo: 0.01, padrao: 0.16 },
  altura: { min: 0.005, max: 0.05, passo: 0.005, padrao: 0.01 },
  espessura: 0.004,
};

export function ehCorrente(tipo) {
  return Object.prototype.hasOwnProperty.call(TIPOS_CORRENTE, tipo);
}

export function criarCorrente(tipo, x = 0, y = 0, angulo = 0) {
  if (!ehCorrente(tipo)) throw new Error(`Tipo de corrente desconhecido: ${tipo}`);
  const v = TIPOS_CORRENTE[tipo].voltas;
  const obj = {
    tipo,
    x,
    y,
    angulo,
    corrente: CORRENTE.padrao,
    sentido: 1,
    voltas: v ? v.padrao : 1,
  };
  if (tipo === 'fioDeitado') {
    obj.comprimento = FIO_DEITADO.comprimento.padrao;
    obj.altura = FIO_DEITADO.altura.padrao;
    obj.ligado = true;
  }
  return obj;
}

/** Corrente (A, com sinal) que passa de fato: zero num fio deitado desligado. */
export const correnteComSinal = (obj) => (obj.ligado === false ? 0 : obj.sentido * obj.corrente);

/** Voltas por metro do solenoide (n = N / L). */
export function voltasPorMetro(solenoide) {
  return solenoide.voltas / SOLENOIDE.comprimento;
}

/** Posições (ao longo do eixo, em m) das voltas de um solenoide. */
export function posicoesDasVoltas(voltas, comprimento = SOLENOIDE.comprimento) {
  const lista = [];
  for (let k = 0; k < voltas; k++) lista.push(-comprimento / 2 + ((k + 0.5) * comprimento) / voltas);
  return lista;
}

/**
 * Elementos de cálculo de uma fonte de corrente (no mundo):
 *  { fios: [{x, y, i, raio}], espiras: [{x, y, ux, uy, a, i}], solenoides: [...] }.
 * O solenoide é uma fileira de espiras, uma por volta (ver somarSolenoide).
 * `rapido`: no solenoide, junta as voltas em grupos quando o ponto está
 * longe (só para desenhar as linhas de campo).
 */
export function elementosDaCorrente(obj, rapido = false) {
  const i = correnteComSinal(obj);
  const vazio = { fios: [], espiras: [], solenoides: [], fiosDeitados: [] };
  if (obj.tipo === 'fio') return { ...vazio, fios: [{ x: obj.x, y: obj.y, i, raio: FIO.raio }] };
  const ux = Math.cos(obj.angulo);
  const uy = Math.sin(obj.angulo);
  if (obj.tipo === 'fioDeitado') {
    const fio = { x: obj.x, y: obj.y, ux, uy, comprimento: obj.comprimento, altura: obj.altura, i };
    return { ...vazio, fiosDeitados: [fio] };
  }
  if (obj.tipo === 'espira') {
    // N voltas juntas equivalem a uma espira com corrente N·I
    return { ...vazio, espiras: [{ x: obj.x, y: obj.y, ux, uy, a: ESPIRA.raio, i: i * obj.voltas }] };
  }
  const solenoide = {
    x: obj.x,
    y: obj.y,
    ux,
    uy,
    a: SOLENOIDE.raio,
    i,
    comprimento: SOLENOIDE.comprimento,
    voltas: obj.voltas,
    rapido,
  };
  return { ...vazio, solenoides: [solenoide] };
}

/** As espiras (uma por volta) de um solenoide, no mundo. */
export function espirasDoSolenoide(obj) {
  const ux = Math.cos(obj.angulo);
  const uy = Math.sin(obj.angulo);
  const i = obj.sentido * obj.corrente;
  return posicoesDasVoltas(obj.voltas).map((s) => ({
    x: obj.x + s * ux,
    y: obj.y + s * uy,
    ux,
    uy,
    a: SOLENOIDE.raio,
    i,
  }));
}

/** Raio de um círculo que envolve toda a fonte (m). */
export function raioEnvolventeCorrente(obj) {
  if (obj.tipo === 'fio') return FIO.raio;
  if (obj.tipo === 'fioDeitado') return obj.comprimento / 2;
  if (obj.tipo === 'espira') return ESPIRA.raio + ESPIRA.raioFio;
  return Math.hypot(SOLENOIDE.comprimento / 2, SOLENOIDE.raio + SOLENOIDE.espessura / 2);
}

/** Distância, à frente do centro, até onde fica a alça de girar (m). */
export function alcanceFrontalCorrente(obj) {
  if (obj.tipo === 'solenoide') return SOLENOIDE.comprimento / 2;
  if (obj.tipo === 'fioDeitado') return obj.comprimento / 2;
  return ESPIRA.raioFio;
}

/**
 * O ponto está dentro do fio (do condutor)? É onde as linhas de campo
 * param e onde o sensor mostra "dentro do fio".
 */
export function dentroDoCondutor(obj, x, y, folga = 0) {
  // o fio deitado passa por cima da mesa: as bússolas e a sonda ficam embaixo dele
  if (obj.tipo === 'fioDeitado') return false;
  if (obj.tipo === 'fio') return Math.hypot(x - obj.x, y - obj.y) <= FIO.raio + folga;
  const p = paraLocal(obj, x, y);
  if (obj.tipo === 'espira') {
    const r = ESPIRA.raioFio + folga;
    return Math.hypot(p.x, Math.abs(p.y) - ESPIRA.raio) <= r;
  }
  const meia = SOLENOIDE.espessura / 2 + folga;
  return Math.abs(p.x) <= SOLENOIDE.comprimento / 2 + meia && Math.abs(Math.abs(p.y) - SOLENOIDE.raio) <= meia;
}

/** O ponto está sobre a fonte, para tocar e arrastar (inclui o miolo)? */
export function sobreACorrente(obj, x, y, folga = 0) {
  if (obj.tipo === 'fio') return dentroDoCondutor(obj, x, y, folga);
  const p = paraLocal(obj, x, y);
  if (obj.tipo === 'fioDeitado') {
    return Math.abs(p.x) <= obj.comprimento / 2 + folga && Math.abs(p.y) <= FIO_DEITADO.espessura / 2 + folga;
  }
  if (obj.tipo === 'espira') {
    return Math.abs(p.x) <= 0.008 + folga && Math.abs(p.y) <= ESPIRA.raio + ESPIRA.raioFio + folga;
  }
  return (
    Math.abs(p.x) <= SOLENOIDE.comprimento / 2 + folga &&
    Math.abs(p.y) <= SOLENOIDE.raio + SOLENOIDE.espessura / 2 + folga
  );
}

/**
 * Segmento de onde partem as linhas de campo de uma fonte de corrente.
 *  - fio: um raio que sai do fio até a borda da tela (as linhas são
 *    círculos em volta do fio e todas cruzam esse raio);
 *  - espira e solenoide: o miolo, de um lado do fio ao outro (todas as
 *    linhas passam por dentro).
 * Devolve { a, b, n } (pontas, em m, e quantas linhas) ou null.
 *
 * @param {object} obj
 * @param {{x0:number,y0:number,x1:number,y1:number}} vista área visível (m)
 * @param {number} escala pixels por metro
 */
export function segmentoDeLinhas(obj, vista, escala) {
  // fio deitado: as linhas dele são círculos em volta do fio, de pé, fora do
  // plano da tela; na mesa aparecem as bússolas e os símbolos ⊙ e ⊗
  if (obj.tipo === 'fioDeitado') return null;
  if (obj.tipo === 'fio') {
    // para o lado da tela com mais espaço
    const opcoes = [
      { dx: 1, dy: 0, d: vista.x1 - obj.x },
      { dx: -1, dy: 0, d: obj.x - vista.x0 },
      { dx: 0, dy: 1, d: vista.y1 - obj.y },
      { dx: 0, dy: -1, d: obj.y - vista.y0 },
    ];
    const { dx, dy, d } = opcoes.reduce((m, o) => (o.d > m.d ? o : m));
    const inicio = FIO.raio + 0.004;
    if (d <= inicio) return null;
    const n = Math.max(2, Math.min(14, Math.round(3.5 * Math.sqrt(obj.corrente))));
    return {
      a: { x: obj.x + inicio * dx, y: obj.y + inicio * dy },
      b: { x: obj.x + d * dx, y: obj.y + d * dy },
      n,
    };
  }
  // longe do fio: junto dele as linhas são só círculos pequenos em volta
  // do fio, que formariam uma mancha escura
  const recuo =
    obj.tipo === 'espira'
      ? ESPIRA.raio - ESPIRA.raioFio - 0.008
      : SOLENOIDE.raio - SOLENOIDE.espessura / 2 - 0.004;
  const a = paraMundo(obj, 0, -recuo);
  const b = paraMundo(obj, 0, recuo);
  const porForca = Math.round(2.5 * Math.sqrt(obj.voltas * obj.corrente));
  const porEspaco = Math.floor((2 * recuo * escala) / 6);
  const n = Math.max(2, Math.min(12, porForca, porEspaco));
  return { a, b, n };
}
