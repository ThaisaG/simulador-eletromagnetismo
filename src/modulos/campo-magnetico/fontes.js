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
 * Junta tudo o que é preciso para calcular o campo: dipolos e polos dos
 * ímãs, fios, espiras e solenoides das correntes e o campo uniforme (Terra).
 * `rapido`: cálculo mais leve longe dos solenoides (para as linhas).
 */
export function montarFontes(objetos, uniforme = null, rapido = false) {
  const imas = objetos.filter((o) => !ehCorrente(o.tipo));
  const correntes = objetos.filter((o) => ehCorrente(o.tipo)).map((o) => elementosDaCorrente(o, rapido));
  return {
    dipolos: imas.flatMap(dipolosDoIma),
    polos: imas.flatMap(polosDoIma),
    fios: correntes.flatMap((c) => c.fios),
    espiras: correntes.flatMap((c) => c.espiras),
    solenoides: correntes.flatMap((c) => c.solenoides),
    uniforme,
  };
}
