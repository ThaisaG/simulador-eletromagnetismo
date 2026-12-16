/**
 * Fontes de campo do simulador: ímãs (barra, ferradura, disco) e
 * correntes (fio, espira, solenoide). Este arquivo junta os dois tipos
 * para o resto do programa poder tratá-los do mesmo jeito.
 */
import {
  TIPOS,
  alcanceFrontal,
  circulosDeLinhas,
  contemPonto,
  criarIma,
  dipolosDoIma,
  polosDoIma,
  prismasDoIma,
  raioEnvolvente,
} from './imas.js';
import {
  TIPOS_CORRENTE,
  alcanceFrontalCorrente,
  criarCorrente,
  dentroDoCondutor,
  ehCorrente,
  elementosDaCorrente,
  raioEnvolventeCorrente,
  segmentoDeLinhas,
  sobreACorrente,
} from './correntes.js';
import { LONGE_PRISMA_RAPIDO } from './fisica.js';

export { ehCorrente };

let proximoId = 1;

/** Um identificador novo, para um objeto criado sem criarFonte (pedaços de ímã). */
export function novoIdDeFonte() {
  return proximoId++;
}

/** Cria um ímã ou uma fonte de corrente, com um identificador único. */
export function criarFonte(tipo, x = 0, y = 0, angulo = 0) {
  const obj = ehCorrente(tipo) ? criarCorrente(tipo, x, y, angulo) : criarIma(tipo, x, y, angulo);
  obj.id = proximoId++;
  return obj;
}

/** Nome para mostrar ("Ímã em barra", "Solenoide"...). */
export function nomeDaFonte(obj) {
  return (ehCorrente(obj.tipo) ? TIPOS_CORRENTE : TIPOS)[obj.tipo].nomeCompleto;
}

/** O fio sozinho não tem o que girar (é igual em todas as direções). */
export function podeGirar(obj) {
  return obj.tipo !== 'fio';
}

export function raioDaFonte(obj) {
  return ehCorrente(obj.tipo) ? raioEnvolventeCorrente(obj) : raioEnvolvente(obj);
}

export function alcanceDaFonte(obj) {
  return ehCorrente(obj.tipo) ? alcanceFrontalCorrente(obj) : alcanceFrontal(obj);
}

/** O ponto está dentro do material (ímã ou fio condutor)? */
export function dentroDaFonte(obj, x, y, folga = 0) {
  return ehCorrente(obj.tipo) ? dentroDoCondutor(obj, x, y, folga) : contemPonto(obj, x, y, folga);
}

/** O ponto está sobre a fonte, para tocar e arrastar? */
export function sobreAFonte(obj, x, y, folga = 0) {
  return ehCorrente(obj.tipo) ? sobreACorrente(obj, x, y, folga) : contemPonto(obj, x, y, folga);
}

/** Círculos (ímãs) e segmentos (correntes) de onde partem as linhas. */
export function partidaDasLinhas(obj, vista, escala) {
  if (ehCorrente(obj.tipo)) {
    const s = segmentoDeLinhas(obj, vista, escala);
    return { circulos: [], segmentos: s ? [s] : [] };
  }
  return { circulos: circulosDeLinhas(obj), segmentos: [] };
}

/**
 * Junta tudo o que é preciso para calcular o campo: dipolos, prismas e
 * polos dos ímãs, fios, espiras e solenoides das correntes e o campo
 * uniforme (Terra).
 * `rapido`: cálculo mais leve longe dos solenoides e das barras (para as
 * linhas).
 */
export function montarFontes(objetos, uniforme = null, rapido = false) {
  // proteção: um objeto com posição, ângulo ou intensidade inválidos (NaN ou
  // infinito) fica de fora, para não estragar o campo em todos os pontos
  const validos = objetos.filter((o) => {
    const ok = numerosFinitos(o);
    if (!ok) avisarFonteInvalida(o);
    return ok;
  });
  const imas = validos.filter((o) => !ehCorrente(o.tipo));
  const correntes = validos.filter((o) => ehCorrente(o.tipo)).map((o) => elementosDaCorrente(o, rapido));
  const so = (lista) => lista.filter(numerosFinitos);
  return {
    dipolos: so(imas.flatMap(dipolosDoIma)),
    // nas linhas, a quadratura de Gauss das faces da barra começa mais perto
    prismas: so(imas.flatMap(prismasDoIma)).map((p) => (rapido ? { ...p, longe: LONGE_PRISMA_RAPIDO } : p)),
    polos: so(imas.flatMap(polosDoIma)),
    fios: so(correntes.flatMap((c) => c.fios)),
    espiras: so(correntes.flatMap((c) => c.espiras)),
    solenoides: so(correntes.flatMap((c) => c.solenoides)),
    uniforme: uniforme && numerosFinitos(uniforme) ? uniforme : null,
  };
}

/** Todos os números (no primeiro nível) do objeto são finitos? */
export function numerosFinitos(o) {
  for (const v of Object.values(o)) if (typeof v === 'number' && !Number.isFinite(v)) return false;
  return true;
}

let ultimoAvisoFonte = -Infinity;
function avisarFonteInvalida(o) {
  const agora = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (agora - ultimoAvisoFonte < 1000) return;
  ultimoAvisoFonte = agora;
  console.warn(`Campo magnético: ${o.tipo ?? 'objeto'} com valor inválido (NaN ou infinito) ficou fora do cálculo.`);
}
