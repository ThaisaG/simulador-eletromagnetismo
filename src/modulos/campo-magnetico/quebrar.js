/**
 * "Quebrar o ímã": um ímã em barra pode ser partido ao meio, e cada
 * pedaço é um ímã completo, com polo Norte e polo Sul.
 *
 * Modelo: a barra é magnetizada por igual ao longo do comprimento (do Sul
 * para o Norte). Um pedaço tem, então, a mesma magnetização e um momento
 * magnético proporcional ao seu tamanho: metade do comprimento, metade do
 * momento. Cada pedaço continua sendo um dipolo (ver imas.js) e o campo
 * total é a soma dos campos de todos os pedaços.
 *
 * Campos extras de um pedaço (além dos de imas.js):
 *  - fracao: fração do comprimento da barra original (1, 1/2, 1/4...);
 *  - grupo: identificador da barra original (os pedaços dela se juntam);
 *  - s: posição (m) do centro do pedaço ao longo da barra original,
 *    medida a partir do centro dela (diz a ordem dos pedaços ao juntar).
 */
import { BARRA, comprimentoDaBarra } from './imas.js';

/** O menor pedaço tem 1/8 da barra: 1 cm. */
export const FRACAO_MINIMA = 1 / 8;
/** Quebrar só enquanto houver no máximo tantos ímãs e correntes na tela. */
export const MAX_OBJETOS_AO_QUEBRAR = 12;
/** Distância (m) entre os dois pedaços logo depois de quebrar. */
export const AFASTAMENTO_AO_QUEBRAR = 0.01;

export const MENSAGEM_QUEBRAR =
  'Não existe polo magnético isolado: cada pedaço continua sendo um ímã completo, com polo norte e polo sul.';
export const TEXTO_DOMINIOS =
  'Dentro do ímã existem pequenas regiões chamadas domínios magnéticos, cada uma funcionando como um ímã minúsculo. Num ímã, eles estão alinhados na mesma direção. Ao quebrar, os domínios de cada pedaço continuam alinhados, então cada pedaço também é um ímã.';

/** Vetor unitário na direção do eixo do ímã (do Sul para o Norte). */
const eixo = (ima) => ({ x: Math.cos(ima.angulo), y: Math.sin(ima.angulo) });

/**
 * Este ímã pode ser quebrado? `total` é quantos ímãs e correntes há na
 * tela. Devolve { pode, motivo } (motivo: texto para o usuário).
 */
export function podeQuebrar(ima, total) {
  if (!ima || ima.tipo !== 'barra') return { pode: false, motivo: 'Só o ímã em barra pode ser quebrado.' };
  if ((ima.fracao ?? 1) / 2 < FRACAO_MINIMA - 1e-9) {
    return { pode: false, motivo: 'Este pedaço já é muito pequeno para quebrar de novo.' };
  }
  if (total >= MAX_OBJETOS_AO_QUEBRAR) {
    return { pode: false, motivo: `Máximo de ${MAX_OBJETOS_AO_QUEBRAR} ímãs e pedaços na tela.` };
  }
  return { pode: true, motivo: '' };
}

/**
 * Quebra a barra ao meio. Devolve os dois pedaços [lado Sul, lado Norte],
 * encostados um no outro, no lugar da barra. Cada um tem metade do
 * comprimento e metade do momento, e o mesmo sentido (do Sul para o Norte):
 * as faces do corte viram um novo polo Norte (no pedaço do lado Sul) e um
 * novo polo Sul (no pedaço do lado Norte).
 * `novoId()` dá o identificador de cada pedaço.
 */
export function quebrarAoMeio(ima, novoId) {
  const fracao = (ima.fracao ?? 1) / 2;
  const quarto = comprimentoDaBarra(ima) / 4;
  const u = eixo(ima);
  const grupo = ima.grupo ?? ima.id;
  const s = ima.s ?? 0;
  return [-1, 1].map((lado) => ({
    ...ima,
    id: novoId(),
    x: ima.x + lado * quarto * u.x,
    y: ima.y + lado * quarto * u.y,
    fracao,
    momento: ima.momento / 2,
    grupo,
    s: s + lado * quarto,
  }));
}

/**
 * Para onde vão os dois pedaços recém-quebrados ao se afastarem um pouco,
 * cada um para o seu lado, ao longo do eixo.
 */
export function posicoesAfastadas([sul, norte], afastamento = AFASTAMENTO_AO_QUEBRAR) {
  const u = eixo(sul);
  const d = afastamento / 2;
  return [
    { x: sul.x - d * u.x, y: sul.y - d * u.y, angulo: sul.angulo },
    { x: norte.x + d * u.x, y: norte.y + d * u.y, angulo: norte.angulo },
  ];
}

/** Os pedaços (do mesmo grupo) de um ímã, incluindo ele mesmo. */
export function pedacosDoGrupo(imas, ima) {
  if (!ima || ima.tipo !== 'barra' || ima.grupo === undefined) return ima ? [ima] : [];
  return imas.filter((i) => i.tipo === 'barra' && i.grupo === ima.grupo);
}

/**
 * Posições em que os pedaços se encaixam de novo, encostados e na ordem
 * da barra original, em volta da `ancora` (o pedaço selecionado, que fica
 * parado). Devolve { alvos: Map(pedaço → {x, y, angulo}), centro } com o
 * centro (m) da barra remontada.
 */
export function posicoesParaJuntar(pedacos, ancora) {
  const ordem = [...pedacos].sort((a, b) => a.s - b.s);
  const u = eixo(ancora);
  // posição de cada centro ao longo do eixo, a partir da ponta Sul
  let acumulado = 0;
  const centros = new Map();
  for (const p of ordem) {
    const l = comprimentoDaBarra(p);
    centros.set(p, acumulado + l / 2);
    acumulado += l;
  }
  const c0 = centros.get(ancora);
  const ponto = (c) => ({ x: ancora.x + (c - c0) * u.x, y: ancora.y + (c - c0) * u.y });
  const alvos = new Map();
  for (const p of ordem) alvos.set(p, { ...ponto(centros.get(p)), angulo: ancora.angulo });
  return { alvos, centro: ponto(acumulado / 2) };
}

/**
 * Junta os pedaços num só ímã (depois de encaixados): o comprimento e o
 * momento são as somas dos pedaços.
 */
export function unirPedacos(pedacos, ancora, id) {
  const { centro } = posicoesParaJuntar(pedacos, ancora);
  const fracao = pedacos.reduce((t, p) => t + (p.fracao ?? 1), 0);
  const momento = pedacos.reduce((t, p) => t + p.momento, 0);
  const s = pedacos.reduce((t, p) => t + p.s * (p.fracao ?? 1), 0) / fracao;
  const unido = { ...ancora, id, x: centro.x, y: centro.y, fracao, momento, s };
  // a barra inteira de novo volta a ser um ímã comum
  if (Math.abs(fracao - 1) < 1e-9) {
    delete unido.fracao;
    delete unido.grupo;
    delete unido.s;
  }
  return unido;
}

/**
 * Domínios magnéticos de uma barra (ou pedaço), para o "Ver por dentro":
 * centros das setinhas, em coordenadas locais (m). Todas apontam do Sul
 * para o Norte (+x local). A grade começa na ponta Sul de cada pedaço,
 * com o mesmo espaçamento: ao quebrar, cada pedaço fica com as mesmas
 * setas que tinha antes.
 */
export function dominiosDaBarra(ima, espacamento) {
  const L = comprimentoDaBarra(ima);
  const W = BARRA.largura;
  const colunas = Math.max(1, Math.round(L / espacamento));
  const linhas = Math.max(1, Math.round(W / espacamento));
  const pontos = [];
  for (let i = 0; i < colunas; i++) {
    for (let j = 0; j < linhas; j++) {
      pontos.push({ x: -L / 2 + (i + 0.5) * (L / colunas), y: -W / 2 + (j + 0.5) * (W / linhas) });
    }
  }
  return pontos;
}
