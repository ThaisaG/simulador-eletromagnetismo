/**
 * Física (simplificada) da cena "Ressonância Magnética".
 *
 * Valores reais: frequência de Larmor do próton, f = 42,58 MHz/T × B.
 * Animação: um modelo clássico e simplificado, para o Ensino Médio. Cada
 * próton é um pequeno ímã que gira em torno de B0 (precessão), mas em
 * "câmera lenta": na realidade são milhões de voltas por segundo.
 *
 * Cada próton tem:
 *  - α: ângulo entre o próton e a direção de B0 (0 = alinhado);
 *  - φ: ângulo do giro em torno de B0 (a fase da precessão).
 * O sinal na bobina receptora vem da parte "deitada" (perpendicular a B0)
 * dos prótons: sen α · cos φ, somada sobre todos eles.
 */

/** Razão giromagnética do próton dividida por 2π: 42,58 MHz por tesla. */
export const GAMA_MHZ_POR_T = 42.58;

/** Campo da Terra típico (T), para comparar com B0. */
export const CAMPO_TERRA_T = 50e-6;

/** Faixa do controle de B0 (T). */
export const B0 = { min: 0.5, max: 3, passo: 0.1, padrao: 1.5 };

/**
 * Tolerância da ressonância: a frequência do pulso precisa estar a menos
 * de 0,5% da frequência de Larmor (ex.: ±0,32 MHz com 1,5 T).
 */
export const TOLERANCIA_RELATIVA = 0.005;

/** Variação do campo produzida pelo gradiente: ±3% de B0 de um lado ao outro. */
export const GRADIENTE_RELATIVO = 0.03;

/** Frequência de Larmor (MHz) para um campo de `b` tesla. */
export function frequenciaLarmor(b) {
  return GAMA_MHZ_POR_T * b;
}

/** Quantas vezes B0 é maior que o campo da Terra. */
export function vezesCampoTerra(b) {
  return b / CAMPO_TERRA_T;
}

/** Tolerância (MHz) da ressonância em torno da frequência `fLarmor`. */
export function tolerancia(fLarmor) {
  return TOLERANCIA_RELATIVA * fLarmor;
}

/**
 * Condição de ressonância: o pulso oscila (quase) exatamente na frequência
 * em que os prótons giram.
 */
export function emRessonancia(fPulso, fLarmor) {
  return fLarmor > 0 && Math.abs(fPulso - fLarmor) <= tolerancia(fLarmor);
}

/**
 * Quanto o pulso consegue inclinar os prótons, de 0 a 1: 1 na frequência
 * exata, 1/4 na borda da tolerância e quase 0 longe dela (como um balanço
 * empurrado fora do ritmo).
 */
export function eficienciaRessonancia(fPulso, fLarmor) {
  if (!(fLarmor > 0)) return 0;
  const x = (fPulso - fLarmor) / tolerancia(fLarmor);
  return 1 / (1 + x * x) ** 2;
}

/**
 * Campo (T) num ponto da fatia: B0, mais o gradiente se ligado.
 * `xi` vai de −1 (um lado da fatia) a +1 (o outro lado).
 */
export function campoNaPosicao(b0, xi, gradienteLigado) {
  return gradienteLigado ? b0 * (1 + GRADIENTE_RELATIVO * xi) : b0;
}

// ---------------------------------------------------------- animação

/** Velocidade da precessão na animação (rad/s): uma volta a cada 2 s. */
export const GIRO_VISUAL = Math.PI;
/** Quanto o gradiente muda a velocidade na animação (exagerado, para ver). */
const EXAGERO_GRADIENTE = 8;
/** Duração do pulso de rádio na animação (s). */
export const DURACAO_PULSO = 3;
/** Rapidez com que o pulso inclina os prótons (rad/s): 90° em 2,5 s. */
const INCLINACAO_POR_S = Math.PI / 2 / 2.5;
/** Rapidez com que o pulso põe os prótons "no mesmo passo" (rad/s). */
const SINCRONIA_POR_S = 4;

/**
 * Tecidos: tempo para voltar à posição (T1) e para perder o passo (T2),
 * em segundos da animação (na realidade, frações de segundo).
 */
export const TECIDOS = {
  unico: { nome: 'Fatia do corpo', t1: 3, t2: 4 },
  A: { nome: 'Tecido A (como gordura)', t1: 1.2, t2: 0.9 },
  B: { nome: 'Tecido B (como líquido)', t1: 4.5, t2: 3.2 },
};

/** Gerador de números aleatórios com semente (sempre a mesma sequência). */
export function aleatorio(semente = 1) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cria os prótons da fatia: `colunas` × `linhas`, com orientações ao acaso.
 * As colunas da esquerda são do tecido A e as da direita, do tecido B.
 */
export function criarProtons({ colunas = 6, linhas = 5, semente = 7 } = {}) {
  const rnd = aleatorio(semente);
  const protons = [];
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      // direção ao acaso no espaço: cos α uniforme entre −1 e 1
      const cosA = 2 * rnd() - 1;
      const alfa = Math.acos(cosA);
      // "leve tendência a se alinhar": com B0, cada próton se inclina um
      // pouco na direção do campo (no desenho, bem mais do que na realidade)
      const alfaEq = Math.acos(0.3 + 0.7 * cosA);
      // pequena diferença de ritmo de cada próton (faz perder o passo)
      const u1 = Math.max(rnd(), 1e-9);
      const u2 = rnd();
      const desvio = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      protons.push({
        coluna: c,
        linha: l,
        // posição na fatia, de −1 a 1 (com um pouco de bagunça)
        xi: colunas > 1 ? -1 + (2 * c) / (colunas - 1) : 0,
        eta: linhas > 1 ? -1 + (2 * l) / (linhas - 1) : 0,
        tremor: { x: (rnd() - 0.5) * 0.35, y: (rnd() - 0.5) * 0.35 },
        tecido: c < colunas / 2 ? 'A' : 'B',
        alfa,
        alfaInicial: alfa,
        alfaEq,
        fase: 2 * Math.PI * rnd(),
        desvio,
      });
    }
  }
  return protons;
}

/** Põe os prótons na posição de equilíbrio com B0 (alinhados de leve). */
export function equilibrar(protons) {
  for (const p of protons) p.alfa = p.alfaEq;
}

/** Volta os prótons às orientações ao acaso do início (sem B0). */
export function desalinhar(protons) {
  for (const p of protons) p.alfa = p.alfaInicial;
}

/** Tecido de um próton conforme a cena (um só tecido ou dois). */
export const tecidoDe = (p, doisTecidos) => (doisTecidos ? TECIDOS[p.tecido] : TECIDOS.unico);

/** Frequência de Larmor (MHz) de um próton. */
export function frequenciaDoProton(p, cena) {
  return frequenciaLarmor(campoNaPosicao(cena.b0, p.xi, cena.gradiente));
}

/** Velocidade (rad/s) do giro na animação para um próton de frequência f. */
export function giroVisual(f, fCentral) {
  if (!(fCentral > 0)) return 0;
  const r = 1 + EXAGERO_GRADIENTE * (f / fCentral - 1);
  return GIRO_VISUAL * Math.max(0.2, Math.min(2.5, r));
}

/**
 * Avança a animação de `dt` segundos.
 *
 * @param {Array} protons
 * @param {object} cena
 * @param {boolean} cena.b0Ligado
 * @param {number} cena.b0 campo principal (T)
 * @param {boolean} cena.gradiente
 * @param {boolean} cena.doisTecidos
 * @param {boolean} cena.voltar os prótons voltam ao equilíbrio (relaxação)
 * @param {boolean} cena.pulso o pulso de rádio está ligado
 * @param {number} cena.fPulso frequência do pulso (MHz)
 * @param {number} cena.fasePulso fase do campo B1 (rad), avançada aqui
 */
export function avancar(protons, cena, dt) {
  if (!cena.b0Ligado || dt <= 0) return;
  const fCentral = frequenciaLarmor(cena.b0);
  if (cena.pulso) cena.fasePulso += giroVisual(cena.fPulso, fCentral) * dt;
  for (const p of protons) {
    const f = frequenciaDoProton(p, cena);
    const tec = tecidoDe(p, cena.doisTecidos);
    let giro = giroVisual(f, fCentral);
    if (cena.voltar && !cena.pulso) giro += p.desvio / tec.t2; // perde o passo
    p.fase += giro * dt;
    if (cena.pulso) {
      // ressonância: inclina até 90° e entra no passo do campo B1
      const e = eficienciaRessonancia(cena.fPulso, f);
      const falta = Math.PI / 2 - p.alfa;
      p.alfa += Math.sign(falta) * Math.min(Math.abs(falta), INCLINACAO_POR_S * e * dt);
      p.fase += SINCRONIA_POR_S * e * Math.sin(cena.fasePulso - p.fase) * dt;
    } else if (cena.voltar) {
      // relaxação: volta aos poucos ao equilíbrio (tempo T1 do tecido)
      p.alfa += (p.alfaEq - p.alfa) * Math.min(1, dt / tec.t1);
    }
    if (p.fase > 1e4) p.fase -= 2 * Math.PI * Math.floor(p.fase / (2 * Math.PI));
  }
}

/**
 * Sinal na bobina receptora (unidades arbitrárias, de −1 a 1): a média da
 * parte "deitada" dos prótons que passam pela bobina. `filtro` escolhe os
 * prótons (por exemplo, só os do tecido A).
 */
export function sinalDaBobina(protons, filtro = () => true) {
  let soma = 0;
  let n = 0;
  for (const p of protons) {
    if (!filtro(p)) continue;
    soma += Math.sin(p.alfa) * Math.cos(p.fase);
    n++;
  }
  return n ? soma / n : 0;
}

/** Inclinação média (graus) dos prótons em relação a B0. */
export function inclinacaoMedia(protons, filtro = () => true) {
  const lista = protons.filter(filtro);
  return lista.length ? (lista.reduce((s, p) => s + p.alfa, 0) / lista.length) * (180 / Math.PI) : 0;
}
