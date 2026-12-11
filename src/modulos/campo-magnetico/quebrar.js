/**
 * "Quebrar o ímã": barra, ferradura e disco podem ser cortados, e cada
 * pedaço é um ímã completo, com polo Norte e polo Sul.
 *
 * Há duas direções de corte:
 *  - atravessando os polos (perpendicular à magnetização): cada pedaço
 *    ganha um polo novo na face do corte, um N e um S frente a frente, e
 *    os pedaços se atraem;
 *  - ao longo dos polos (paralelo à magnetização): os pedaços ficam lado
 *    a lado, cada um com N e S nas mesmas pontas do original; polos iguais
 *    lado a lado se repelem.
 * Na ferradura dá também para cortar só uma das pernas.
 *
 * Modelo: o ímã é magnetizado por igual (barra e disco: do Sul para o
 * Norte, ao longo do eixo; ferradura: ao longo da linha central, da ponta
 * Sul para a ponta Norte). Um pedaço tem a mesma magnetização e um
 * momento magnético proporcional ao seu tamanho. O campo total é a soma
 * dos campos de todos os pedaços (ver imas.js).
 *
 * Campos extras de um pedaço (além dos de imas.js: fracao, fracaoLargura,
 * metade, trecho):
 *  - grupo: identificador do ímã original (os pedaços dele se juntam);
 *  - origem: { x, y } (m), onde fica o ponto (x, y) do pedaço no
 *    referencial do ímã original (diz onde ele se encaixa ao juntar).
 */
import {
  BARRA,
  CENTRO_MEIO_DISCO,
  COMPRIMENTO_FERRADURA,
  FERRADURA,
  PERNA_FERRADURA,
  comprimentoDaBarra,
  ehPedaco,
  larguraDaBarra,
  paraMundo,
  pontoDaFerradura,
  trechoDaFerradura,
} from './imas.js';

/** O menor pedaço tem 1/8 da barra: 1 cm. */
export const FRACAO_MINIMA = 1 / 8;
/** A barra mais fina tem 1/4 da largura: 0,5 cm. */
export const FRACAO_LARGURA_MINIMA = 1 / 4;
/** Menores pedaços da ferradura (m): comprimento e espessura. */
export const COMPRIMENTO_MINIMO_FERRADURA = 0.015;
export const ESPESSURA_MINIMA_FERRADURA = 0.004;
/** Quebrar só enquanto houver no máximo tantos ímãs e correntes na tela. */
export const MAX_OBJETOS_AO_QUEBRAR = 12;
/** Distância (m) entre os dois pedaços logo depois de quebrar. */
export const AFASTAMENTO_AO_QUEBRAR = 0.01;
/** Cortados ao longo dos polos, os pedaços se repelem e se afastam mais. */
export const AFASTAMENTO_AO_LONGO = 0.012;
/** Folga (m) entre os pedaços logo que nascem: nunca começam sobrepostos. */
export const FOLGA_AO_QUEBRAR = 0.001;

/**
 * Separa os pedaços recém-cortados por uma pequena folga, na mesma direção
 * em que depois se afastam (`afastar`, de quebrar()). Os pedaços são
 * alterados. Assim, nem no primeiro instante eles se sobrepõem.
 * `encostados(a, b)` (opcional): se dado, a folga dobra até os pedaços não
 * se tocarem mais (no máximo até as posições de `afastar`).
 */
export function separarComFolga(pedacos, afastar, folga = FOLGA_AO_QUEBRAR, encostados = null) {
  if (pedacos.length !== 2) return pedacos;
  const origem = pedacos.map((p) => ({ x: p.x, y: p.y }));
  const d = pedacos.map((p, k) => ({ x: afastar[k].x - p.x, y: afastar[k].y - p.y }));
  const relativa = Math.hypot(d[1].x - d[0].x, d[1].y - d[0].y);
  if (!(relativa > 0)) return pedacos;
  for (let g = folga; ; g *= 2) {
    const f = Math.min(1, g / relativa);
    pedacos.forEach((p, k) => {
      p.x = origem[k].x + f * d[k].x;
      p.y = origem[k].y + f * d[k].y;
    });
    if (f >= 1 || !encostados || !encostados(pedacos[0], pedacos[1])) return pedacos;
  }
}

export const MENSAGEM_QUEBRAR =
  'Não existe polo magnético isolado: cada pedaço continua sendo um ímã completo, com polo norte e polo sul.';
export const TEXTO_DOMINIOS =
  'Dentro do ímã existem pequenas regiões chamadas domínios magnéticos, cada uma funcionando como um ímã minúsculo. Num ímã, eles estão alinhados na mesma direção. Ao quebrar, os domínios de cada pedaço continuam alinhados, então cada pedaço também é um ímã.';

export const TEXTO_ATRAVESSANDO =
  'O corte atravessou os polos: nas faces do corte apareceram um polo N e um polo S, frente a frente. Por isso os pedaços se atraem.';
export const TEXTO_AO_LONGO =
  'O corte foi ao longo dos polos: cada pedaço tem N e S nas mesmas pontas do ímã original. Com polos iguais lado a lado, os pedaços se repelem e se afastam um pouco.';
export const TEXTO_PERNA =
  'O pedaço da perna também é um ímã completo: o polo novo apareceu na face do corte, e o resto da ferradura ganhou ali o polo oposto. Por isso eles se atraem.';

/** Os cortes possíveis, com o texto dos botões. */
export const CORTES = {
  atravessando: { rotulo: 'Cortar atravessando os polos', curto: 'Atravessando', texto: TEXTO_ATRAVESSANDO },
  'ao-longo': { rotulo: 'Cortar ao longo dos polos', curto: 'Ao longo', texto: TEXTO_AO_LONGO },
  'perna-norte': { rotulo: 'Cortar só a perna do N', curto: 'Perna do N', texto: TEXTO_PERNA },
  'perna-sul': { rotulo: 'Cortar só a perna do S', curto: 'Perna do S', texto: TEXTO_PERNA },
};

/** Mensagem mostrada depois de um corte. */
export function mensagemDoCorte(corte) {
  return `${MENSAGEM_QUEBRAR} ${CORTES[corte].texto}`;
}

/** Vetor unitário na direção do eixo do ímã (do Sul para o Norte). */
const eixo = (ima) => ({ x: Math.cos(ima.angulo), y: Math.sin(ima.angulo) });
const ehIma = (ima) => ['barra', 'disco', 'ferradura'].includes(ima?.tipo);

/**
 * Este ímã pode ser quebrado? `total` é quantos ímãs e correntes há na
 * tela. Devolve { pode, motivo } (motivo: texto para o usuário).
 */
export function podeQuebrar(ima, total) {
  return podeCortar(ima, 'atravessando', total);
}

/** Os cortes que valem para este ímã (na ordem dos botões). */
export function cortesDoIma(ima) {
  if (!ehIma(ima)) return [];
  if (ima.tipo === 'ferradura' && !ehPedaco(ima)) {
    return ['atravessando', 'ao-longo', 'perna-norte', 'perna-sul'];
  }
  return ['atravessando', 'ao-longo'];
}

/**
 * Este ímã pode ser cortado assim? `total` é quantos ímãs e correntes há
 * na tela. Devolve { pode, motivo } (motivo: texto para o usuário).
 */
export function podeCortar(ima, corte, total) {
  if (!ehIma(ima)) return { pode: false, motivo: 'Só ímãs podem ser quebrados.' };
  if (!cortesDoIma(ima).includes(corte)) return { pode: false, motivo: 'Este corte não vale para este ímã.' };
  const pequeno = { pode: false, motivo: 'Este pedaço já é muito pequeno para quebrar de novo.' };
  const fino = { pode: false, motivo: 'Este pedaço já é muito fino para cortar de novo ao longo dos polos.' };
  if (ima.tipo === 'barra') {
    if (corte === 'atravessando' && (ima.fracao ?? 1) / 2 < FRACAO_MINIMA - 1e-9) return pequeno;
    if (corte === 'ao-longo' && (ima.fracaoLargura ?? 1) / 2 < FRACAO_LARGURA_MINIMA - 1e-9) return fino;
  } else if (ima.tipo === 'disco') {
    if (ehPedaco(ima)) return { pode: false, motivo: 'A metade do disco não pode ser cortada de novo.' };
  } else {
    const t = trechoDaFerradura(ima);
    if (corte === 'atravessando' && (t.u1 - t.u0) / 2 < COMPRIMENTO_MINIMO_FERRADURA - 1e-9) return pequeno;
    if (corte === 'ao-longo' && (t.w1 - t.w0) / 2 < ESPESSURA_MINIMA_FERRADURA - 1e-9) return fino;
  }
  if (total >= MAX_OBJETOS_AO_QUEBRAR) {
    return { pode: false, motivo: `Máximo de ${MAX_OBJETOS_AO_QUEBRAR} ímãs e pedaços na tela.` };
  }
  return { pode: true, motivo: '' };
}

const cm = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

/** Nome de um pedaço, para o painel ("Pedaço de ímã (4 cm)"...). */
export function nomeDoPedaco(ima) {
  if (ima.tipo === 'barra') {
    const L = cm.format(comprimentoDaBarra(ima) * 100);
    if ((ima.fracaoLargura ?? 1) === 1) return `Pedaço de ímã (${L} cm)`;
    return `Pedaço de ímã (${L} cm × ${cm.format(larguraDaBarra(ima) * 100)} cm)`;
  }
  if (ima.tipo === 'disco') return 'Metade do ímã em disco';
  const t = trechoDaFerradura(ima);
  const reto = t.u1 <= PERNA_FERRADURA + 1e-9 || t.u0 >= COMPRIMENTO_FERRADURA - PERNA_FERRADURA - 1e-9;
  return reto ? 'Pedaço reto da ferradura' : 'Pedaço da ferradura';
}

/** Fração do ímã original (em volume) que um pedaço tem. */
export function fracaoDoVolume(ima) {
  if (ima.tipo === 'barra') return (ima.fracao ?? 1) * (ima.fracaoLargura ?? 1);
  if (ima.tipo === 'disco') return ima.metade === undefined ? 1 : 1 / 2;
  const t = trechoDaFerradura(ima);
  return ((t.u1 - t.u0) / COMPRIMENTO_FERRADURA) * ((t.w1 - t.w0) / FERRADURA.espessura);
}

/** Um ponto do referencial do ímã original, no mundo, visto a partir do pedaço. */
function doOriginal(ima, p) {
  const o = ima.origem ?? { x: 0, y: 0 };
  return paraMundo(ima, p.x - o.x, p.y - o.y);
}

/** Um vetor do referencial do ímã, no mundo. */
function girarVetor(ima, v) {
  const c = Math.cos(ima.angulo);
  const s = Math.sin(ima.angulo);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

/**
 * Cria um pedaço: cópia do ímã, com `campos` próprios, o ponto `origem`
 * (no referencial do ímã original) e a fração `parte` da força do ímã.
 */
function pedaco(ima, novoId, campos, origem, parte) {
  const p = {
    ...ima,
    ...campos,
    id: novoId(),
    momento: ima.momento * parte,
    grupo: ima.grupo ?? ima.id,
    origem,
  };
  const pos = doOriginal(ima, origem);
  p.x = pos.x;
  p.y = pos.y;
  delete p.s;
  return p;
}

/**
 * Corta o ímã. Devolve { pedacos, afastar, mensagem }:
 *  - pedacos: os dois pedaços, encostados, no lugar do ímã;
 *  - afastar: para onde cada pedaço vai logo depois ({ x, y, angulo }),
 *    um pouco afastado do outro;
 *  - mensagem: o texto para o usuário.
 * Barra e disco, atravessando os polos: [lado Sul, lado Norte].
 * Ferradura, atravessando: [lado da ponta Norte, lado da ponta Sul].
 * Ao longo dos polos: [lado de dentro (y < 0 ou w < 0), lado de fora].
 * Perna: [pedaço reto da perna, resto da ferradura].
 */
export function quebrar(ima, corte, novoId) {
  const o = ima.origem ?? { x: 0, y: 0 };
  let pedacos;
  let direcoes; // deslocamento de cada pedaço ao se afastar (referencial do ímã)
  if (ima.tipo === 'barra') {
    if (corte === 'atravessando') {
      const quarto = comprimentoDaBarra(ima) / 4;
      pedacos = [-1, 1].map((lado) =>
        pedaco(ima, novoId, { fracao: (ima.fracao ?? 1) / 2 }, { x: o.x + lado * quarto, y: o.y }, 1 / 2),
      );
      direcoes = [{ x: -AFASTAMENTO_AO_QUEBRAR / 2, y: 0 }, { x: AFASTAMENTO_AO_QUEBRAR / 2, y: 0 }];
    } else {
      const quarto = larguraDaBarra(ima) / 4;
      pedacos = [-1, 1].map((lado) =>
        pedaco(ima, novoId, { fracaoLargura: (ima.fracaoLargura ?? 1) / 2 }, { x: o.x, y: o.y + lado * quarto }, 1 / 2),
      );
      direcoes = [{ x: 0, y: -AFASTAMENTO_AO_LONGO / 2 }, { x: 0, y: AFASTAMENTO_AO_LONGO / 2 }];
    }
  } else if (ima.tipo === 'disco') {
    // metades: atravessando, o corte é a linha x = 0 (perpendicular ao
    // eixo S→N); ao longo, a linha y = 0
    const metades = corte === 'atravessando' ? [Math.PI, 0] : [-Math.PI / 2, Math.PI / 2];
    pedacos = metades.map((d) =>
      pedaco(ima, novoId, { metade: d }, { x: CENTRO_MEIO_DISCO * Math.cos(d), y: CENTRO_MEIO_DISCO * Math.sin(d) }, 1 / 2),
    );
    const a = (corte === 'atravessando' ? AFASTAMENTO_AO_QUEBRAR : AFASTAMENTO_AO_LONGO) / 2;
    direcoes = metades.map((d) => ({ x: a * Math.cos(d), y: a * Math.sin(d) }));
  } else {
    const t = trechoDaFerradura(ima);
    const comprimento = t.u1 - t.u0;
    const centro = (u0, u1, w0, w1) => pontoDaFerradura((u0 + u1) / 2, (w0 + w1) / 2);
    const novo = (u0, u1, w0, w1) => {
      const c = centro(u0, u1, w0, w1);
      return pedaco(ima, novoId, { trecho: { u0, u1, w0, w1 } }, { x: c.x, y: c.y },
        (u1 - u0) / comprimento * ((w1 - w0) / (t.w1 - t.w0)));
    };
    if (corte === 'ao-longo') {
      const wm = (t.w0 + t.w1) / 2;
      pedacos = [novo(t.u0, t.u1, t.w0, wm), novo(t.u0, t.u1, wm, t.w1)];
      // lado a lado, polos iguais se repelem: cada um vai para um lado
      const n = pontoDaFerradura((t.u0 + t.u1) / 2);
      const a = AFASTAMENTO_AO_LONGO / 2;
      direcoes = [{ x: -a * n.nx, y: -a * n.ny }, { x: a * n.nx, y: a * n.ny }];
    } else {
      let uc;
      if (corte === 'perna-norte') uc = PERNA_FERRADURA / 2;
      else if (corte === 'perna-sul') uc = COMPRIMENTO_FERRADURA - PERNA_FERRADURA / 2;
      else uc = (t.u0 + t.u1) / 2;
      pedacos = [novo(t.u0, uc, t.w0, t.w1), novo(uc, t.u1, t.w0, t.w1)];
      const d = pontoDaFerradura(uc);
      const a = AFASTAMENTO_AO_QUEBRAR / 2;
      direcoes = [{ x: -a * d.tx, y: -a * d.ty }, { x: a * d.tx, y: a * d.ty }];
      if (corte !== 'atravessando') {
        // perna: o pedaço reto se afasta, o resto da ferradura fica
        direcoes = [{ x: -2 * a * d.tx, y: -2 * a * d.ty }, { x: 0, y: 0 }];
        if (corte === 'perna-sul') {
          pedacos.reverse();
          direcoes = [{ x: 2 * a * d.tx, y: 2 * a * d.ty }, { x: 0, y: 0 }];
        }
      }
    }
  }
  const afastar = pedacos.map((p, k) => {
    const v = girarVetor(ima, direcoes[k]);
    return { x: p.x + v.x, y: p.y + v.y, angulo: p.angulo };
  });
  return { pedacos, afastar, mensagem: mensagemDoCorte(corte) };
}

/**
 * A linha do corte, para mostrar antes de cortar: pontos no referencial
 * do ímã (relativos ao ponto x, y dele, sem girar), um pouco além do ímã.
 */
export function linhaDoCorte(ima, corte) {
  const sobra = 0.004;
  if (ima.tipo === 'barra') {
    const L = comprimentoDaBarra(ima) / 2 + sobra;
    const W = larguraDaBarra(ima) / 2 + sobra;
    return corte === 'atravessando' ? [{ x: 0, y: -W }, { x: 0, y: W }] : [{ x: -L, y: 0 }, { x: L, y: 0 }];
  }
  const o = ima.origem ?? { x: 0, y: 0 };
  const local = (p) => ({ x: p.x - o.x, y: p.y - o.y });
  if (ima.tipo === 'disco') {
    const r = 0.015 + sobra;
    return corte === 'atravessando' ? [{ x: 0, y: -r }, { x: 0, y: r }] : [{ x: -r, y: 0 }, { x: r, y: 0 }];
  }
  const t = trechoDaFerradura(ima);
  if (corte === 'ao-longo') {
    const wm = (t.w0 + t.w1) / 2;
    const ida = [];
    const passo = (t.u1 - t.u0) / 40;
    for (let k = -1; k <= 41; k++) {
      const u = Math.max(t.u0, Math.min(t.u1, t.u0 + k * passo));
      const p = pontoDaFerradura(u, wm);
      // além das faces, segue reto
      const extra = k < 0 ? -sobra : k > 40 ? sobra : 0;
      ida.push(local({ x: p.x + extra * p.tx, y: p.y + extra * p.ty }));
    }
    return ida;
  }
  let uc;
  if (corte === 'perna-norte') uc = PERNA_FERRADURA / 2;
  else if (corte === 'perna-sul') uc = COMPRIMENTO_FERRADURA - PERNA_FERRADURA / 2;
  else uc = (t.u0 + t.u1) / 2;
  return [t.w0 - sobra, t.w1 + sobra].map((w) => local(pontoDaFerradura(uc, w)));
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
  return quebrar(ima, 'atravessando', novoId).pedacos;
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
  if (!ehIma(ima) || !ehPedaco(ima)) return ima ? [ima] : [];
  return imas.filter((i) => i.tipo === ima.tipo && i.grupo === ima.grupo);
}

/**
 * Os pedaços são pedaços de barra cortados só atravessando os polos (uma
 * fileira, todos com a mesma largura e no mesmo lugar ao longo da
 * largura)? Então se juntam encostados, na ordem, mesmo faltando algum.
 */
function emFileira(pedacos) {
  const [p0] = pedacos;
  return pedacos.every(
    (p) =>
      p.tipo === 'barra' &&
      (p.fracaoLargura ?? 1) === (p0.fracaoLargura ?? 1) &&
      Math.abs((p.origem?.y ?? 0) - (p0.origem?.y ?? 0)) < 1e-9,
  );
}

/**
 * Posições em que os pedaços se encaixam de novo, encostados e na ordem
 * da barra original, em volta da `ancora` (o pedaço selecionado, que fica
 * parado). Devolve { alvos: Map(pedaço → {x, y, angulo}), centro } com o
 * centro (m) da barra remontada.
 */
export function posicoesParaJuntar(pedacos, ancora) {
  if (!emFileira(pedacos)) {
    // cada pedaço volta ao seu lugar no ímã original
    const oa = ancora.origem ?? { x: 0, y: 0 };
    const alvos = new Map();
    for (const p of pedacos) {
      const o = p.origem ?? { x: 0, y: 0 };
      alvos.set(p, { ...paraMundo(ancora, o.x - oa.x, o.y - oa.y), angulo: ancora.angulo });
    }
    return { alvos, centro: paraMundo(ancora, -oa.x, -oa.y) };
  }
  const ordem = [...pedacos].sort((a, b) => a.origem.x - b.origem.x);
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
 * Junta os pedaços num só ímã (depois de encaixados). Com todos os
 * pedaços, volta o ímã original (a força é a soma das forças). Faltando
 * algum, pedaços de barra numa fileira viram uma barra menor; nos outros
 * casos, devolve null: os pedaços ficam encaixados, mas separados.
 */
export function unirPedacos(pedacos, ancora, id) {
  const { centro } = posicoesParaJuntar(pedacos, ancora);
  const momento = pedacos.reduce((t, p) => t + p.momento, 0);
  const inteiro = Math.abs(pedacos.reduce((t, p) => t + fracaoDoVolume(p), 0) - 1) < 1e-9;
  if (inteiro) {
    // todos os pedaços: volta a ser o ímã original, um ímã comum
    const unido = { ...ancora, id, x: centro.x, y: centro.y, momento };
    for (const campo of ['fracao', 'fracaoLargura', 'metade', 'trecho', 'grupo', 'origem', 's']) delete unido[campo];
    return unido;
  }
  if (!emFileira(pedacos)) return null; // ficam encaixados, mas separados
  const fracao = pedacos.reduce((t, p) => t + (p.fracao ?? 1), 0);
  const sx = pedacos.reduce((t, p) => t + p.origem.x * (p.fracao ?? 1), 0) / fracao;
  return { ...ancora, id, x: centro.x, y: centro.y, fracao, momento, origem: { x: sx, y: ancora.origem.y } };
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
  const W = larguraDaBarra(ima);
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

/**
 * Domínios magnéticos de qualquer ímã (ou pedaço): [{ x, y, angulo }],
 * no referencial local do ímã; `angulo` é a direção da setinha (do Sul
 * para o Norte). Barra e disco: todas para +x. Ferradura: ao longo da
 * linha central, da ponta Sul para a ponta Norte.
 */
export function dominiosDoIma(ima, espacamento) {
  if (ima.tipo === 'barra') return dominiosDaBarra(ima, espacamento).map((p) => ({ ...p, angulo: 0 }));
  const o = ima.origem ?? { x: 0, y: 0 };
  const pontos = [];
  if (ima.tipo === 'disco') {
    // grade do disco inteiro (a mesma nas duas metades), só dentro da forma
    const r = 0.015;
    const n = Math.max(2, Math.round((2 * r) / espacamento));
    const passo = (2 * r) / n;
    const d = ima.metade;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = -r + (i + 0.5) * passo;
        const y = -r + (j + 0.5) * passo;
        if (Math.hypot(x, y) > r - passo * 0.3) continue;
        if (d !== undefined && x * Math.cos(d) + y * Math.sin(d) < 0) continue;
        pontos.push({ x: x - o.x, y: y - o.y, angulo: 0 });
      }
    }
    return pontos;
  }
  const t = trechoDaFerradura(ima);
  const nu = Math.max(1, Math.round((t.u1 - t.u0) / espacamento));
  const nw = Math.max(1, Math.round((t.w1 - t.w0) / espacamento));
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nw; j++) {
      const p = pontoDaFerradura(t.u0 + ((i + 0.5) * (t.u1 - t.u0)) / nu, t.w0 + ((j + 0.5) * (t.w1 - t.w0)) / nw);
      pontos.push({ x: p.x - o.x, y: p.y - o.y, angulo: Math.atan2(-p.ty, -p.tx) });
    }
  }
  return pontos;
}
