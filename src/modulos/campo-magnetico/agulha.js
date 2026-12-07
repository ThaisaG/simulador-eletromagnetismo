/**
 * Movimento da agulha de uma bússola avulsa.
 *
 * A agulha é um pequeno ímã que pode girar. O campo B exerce sobre ela um
 * torque que a puxa para a direção do campo:
 *
 *   τ = m · B · sen(φ − θ)
 *
 * (θ = ângulo da agulha, φ = ângulo do campo). Somando o atrito, que freia
 * a rotação, a equação do movimento fica
 *
 *   θ'' = ω0² · sen(φ − θ) − γ · θ'
 *
 * com ω0² = m·B / I (I = momento de inércia da agulha). Por isso a agulha
 * passa um pouco da direção do campo, volta, oscila e vai parando
 * (movimento amortecido). Quanto mais forte o campo, mais rápido ela oscila.
 */

export const AGULHA = {
  /** Frequência angular (rad/s) com um campo de referência de 25 µT:
   *  cerca de uma oscilação por segundo, como numa bússola escolar. */
  omegaReferencia: 2 * Math.PI * 0.9,
  campoReferencia: 25e-6,
  /** Limite da frequência, para a animação continuar visível perto dos ímãs. */
  omegaMaxima: 2 * Math.PI * 4,
  /** Fração do amortecimento crítico: a agulha oscila algumas vezes. */
  amortecimento: 0.18,
  /** Atrito mínimo no eixo (1/s): sem campo, a agulha vai parando. */
  atritoEixo: 0.8,
  /** Passo máximo de integração (s), para o cálculo ficar estável. */
  passoMaximo: 0.004,
};

/** Campo abaixo do qual o aviso "sem o campo da Terra" aparece (T). */
export const LIMIAR_CAMPO_FRACO = 10e-6;

/** Ângulo no intervalo (−π, π]. */
export function normalizarAngulo(a) {
  const r = a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));
  return r === -Math.PI ? Math.PI : r;
}

/** Frequência natural de oscilação (rad/s) num campo de módulo b (T). */
export function frequenciaNatural(b) {
  const { omegaReferencia, campoReferencia, omegaMaxima } = AGULHA;
  return Math.min(omegaMaxima, omegaReferencia * Math.sqrt(b / campoReferencia));
}

/**
 * Avança o movimento da agulha por um intervalo de tempo dt (s).
 * Altera e devolve `agulha` = { angulo, velocidade } (rad e rad/s).
 *
 * @param {{angulo:number, velocidade:number}} agulha
 * @param {{bx:number, by:number}} campo campo total no ponto (T)
 * @param {number} dt
 */
export function passoAgulha(agulha, campo, dt) {
  const b = Math.hypot(campo.bx, campo.by);
  const alvo = Math.atan2(campo.by, campo.bx);
  const w0 = b > 0 ? frequenciaNatural(b) : 0;
  const gamma = 2 * AGULHA.amortecimento * w0 + AGULHA.atritoEixo;
  const n = Math.max(1, Math.ceil(dt / AGULHA.passoMaximo));
  const h = dt / n;
  let { angulo, velocidade } = agulha;
  for (let i = 0; i < n; i++) {
    // Euler semi-implícito: estável para oscilações
    const aceleracao = w0 * w0 * Math.sin(alvo - angulo) - gamma * velocidade;
    velocidade += aceleracao * h;
    angulo += velocidade * h;
  }
  agulha.angulo = normalizarAngulo(angulo);
  agulha.velocidade = velocidade;
  return agulha;
}

/** A agulha está parada (e alinhada ao campo, se houver campo)? */
export function emRepouso(agulha, campo) {
  if (Math.abs(agulha.velocidade) > 0.01) return false;
  const b = Math.hypot(campo.bx, campo.by);
  if (b === 0) return true;
  const alvo = Math.atan2(campo.by, campo.bx);
  return Math.abs(normalizarAngulo(alvo - agulha.angulo)) < 0.002;
}

/**
 * Deve aparecer o aviso de que, sem o campo da Terra, a agulha não teria
 * para onde apontar? Sim quando a Terra está desligada e o campo dos ímãs
 * no ponto é muito fraco (bússola longe de qualquer ímã).
 *
 * @param {{bx:number, by:number}} campoDosImas campo só dos ímãs (T)
 * @param {boolean} terraLigada
 */
export function precisaAvisoSemTerra(campoDosImas, terraLigada) {
  return !terraLigada && Math.hypot(campoDosImas.bx, campoDosImas.by) < LIMIAR_CAMPO_FRACO;
}
