/**
 * Física (simplificada) da cena "Materiais no campo magnético".
 *
 * Unidades do SI. Coordenadas da tela: x para a direita, y PARA BAIXO
 * (a gravidade aponta para +y).
 *
 * Modelo: cada amostra é uma pequena esfera que vira um dipolo induzido
 * pelo campo do ímã no seu centro:
 *
 *   M = χef · B / μ0   (magnetização, A/m)      m = M · V   (momento, A·m²)
 *
 * com χef = 3χ / (3 + χ), a susceptibilidade "efetiva" de uma esfera (o
 * próprio campo da esfera reduz a magnetização). Para χ pequeno, χef ≈ χ;
 * para o ferro (χ ≈ 1000), χef ≈ 3; para o supercondutor (χ = −1),
 * χef = −1,5, e o campo dentro dele fica exatamente nulo.
 *
 * O ferro tem saturação: |M| não passa de Ms (≈ 1,7 × 10⁶ A/m).
 *
 * A força sobre a amostra é F = (m·∇)B. Para m = χef·V·B/μ0, isso é
 * F = (χef·V / 2μ0) ∇(B²): com χ > 0 a amostra vai para onde o campo é
 * mais forte (é atraída); com χ < 0, para onde ele é mais fraco (repelida).
 *
 * Simplificação: cada amostra sente só o campo do ímã (não o das outras
 * amostras). As linhas de campo e o gaussímetro mostram a soma de tudo.
 */
import { MU0 } from '../campo-magnetico/fisica.js';

export { MU0 };
export const G = 9.8;

/** Raio das amostras (esferas penduradas), em m. */
export const RAIO_AMOSTRA = 0.008;
export const volumeEsfera = (r) => (4 / 3) * Math.PI * r ** 3;
export const VOLUME_AMOSTRA = volumeEsfera(RAIO_AMOSTRA);
/** Comprimento do fio do pêndulo (do ponto de apoio ao centro da amostra). */
export const COMPRIMENTO_FIO = 0.1;
export const MAX_AMOSTRAS = 4;

/** Temperatura de Curie do ferro (°C). */
export const CURIE_FERRO = 770;
/** Magnetização de saturação do ferro à temperatura ambiente (A/m). */
export const MS_FERRO = 1.7e6;
/** Susceptibilidade do ferro acima da temperatura de Curie (paramagnético; aproximada). */
export const CHI_FERRO_QUENTE = 1e-3;
/** Fração da magnetização que fica depois de afastar do ímã. */
export const REMANENCIA = { doce: 0.02, aco: 0.6 };

/**
 * Para os materiais paramagnéticos e diamagnéticos, a força é multiplicada
 * por este fator, para o efeito ficar visível (pode ser desligado: "tamanho
 * real").
 */
export const FATOR_AMPLIACAO = 1000;

/** Materiais e valores aproximados de susceptibilidade e densidade. */
export const MATERIAIS = {
  ferro: { nome: 'Ferro', classe: 'ferro', chi: 1000, densidade: 7870, cor: '#69737b' },
  aluminio: { nome: 'Alumínio', classe: 'para', chi: 2e-5, densidade: 2700, cor: '#c9ced4' },
  cobre: { nome: 'Cobre', classe: 'dia', chi: -1e-5, densidade: 8960, cor: '#c8743d' },
  agua: { nome: 'Água', classe: 'dia', chi: -9e-6, densidade: 1000, cor: '#6fb7ee' },
  bismuto: { nome: 'Bismuto', classe: 'dia', chi: -1.7e-4, densidade: 9780, cor: '#c9a6d8' },
  grafite: { nome: 'Grafite pirolítico', classe: 'dia', chi: -4e-4, densidade: 2200, cor: '#3d3f42' },
  supercondutor: { nome: 'Supercondutor', classe: 'super', chi: -1, densidade: 6300, cor: '#2c3440', tc: 92 },
};
export const ORDEM_MATERIAIS = ['ferro', 'aluminio', 'cobre', 'agua', 'bismuto', 'grafite', 'supercondutor'];

/** Faixas dos controles de temperatura. */
export const TEMPERATURA_FERRO = { min: 20, max: 1000, passo: 10, padrao: 20 }; // °C
export const TEMPERATURA_SUPER = { min: 50, max: 150, passo: 1, padrao: 77 }; // K (77 K: nitrogênio líquido)

/** Susceptibilidade efetiva de uma esfera. */
export function chiEfetivo(chi) {
  return (3 * chi) / (3 + chi);
}

/** Magnetização de saturação do ferro (A/m) a `t` °C: some na temperatura de Curie. */
export function saturacaoFerro(t) {
  const tc = CURIE_FERRO + 273.15;
  const f = (tk) => Math.cbrt(Math.max(0, 1 - tk / tc));
  return (MS_FERRO * f(t + 273.15)) / f(20 + 273.15);
}

/** Uma amostra nova, pendurada com o ponto de apoio em x = `px`. */
let proximoId = 1;
export function criarAmostra(material, px = 0.05) {
  return {
    id: proximoId++,
    material,
    px,
    theta: 0, // ângulo do fio com a vertical (rad; > 0: amostra para a direita)
    omega: 0,
    tipoFerro: 'doce',
    temperaturaFerro: TEMPERATURA_FERRO.padrao,
    temperaturaSuper: TEMPERATURA_SUPER.padrao,
    rem: { x: 0, y: 0 }, // magnetização que ficou (aço), A/m
    verDentro: false,
    contato: false, // encostada no ímã
  };
}

/**
 * Como a amostra se comporta agora: classe ('ferro', 'para', 'dia',
 * 'super' ou 'normal'), susceptibilidade e saturação.
 */
export function comportamento(a) {
  const mat = MATERIAIS[a.material];
  if (mat.classe === 'ferro') {
    if (a.temperaturaFerro < CURIE_FERRO) {
      return { classe: 'ferro', chi: mat.chi, ms: saturacaoFerro(a.temperaturaFerro) };
    }
    return { classe: 'para', chi: CHI_FERRO_QUENTE, ms: Infinity };
  }
  if (mat.classe === 'super') {
    return a.temperaturaSuper < mat.tc ? { classe: 'super', chi: -1, ms: Infinity } : { classe: 'normal', chi: 0, ms: Infinity };
  }
  return { classe: mat.classe, chi: mat.chi, ms: Infinity };
}

/** Limita o módulo de um vetor. */
function limitar(v, max) {
  const n = Math.hypot(v.x, v.y);
  return n > max ? { x: (v.x * max) / n, y: (v.y * max) / n } : v;
}

/** Magnetização induzida (A/m) pelo campo `b` (T), sem a parte que ficou. */
export function magnetizacaoInduzida(a, b) {
  const { chi, ms } = comportamento(a);
  const k = chiEfetivo(chi) / MU0;
  return limitar({ x: k * b.bx, y: k * b.by }, ms);
}

/** Magnetização total (A/m) da amostra no campo `b` (T): induzida + a que ficou. */
export function magnetizacao(a, b) {
  const { classe, ms } = comportamento(a);
  const ind = magnetizacaoInduzida(a, b);
  if (classe !== 'ferro') return ind;
  return limitar({ x: ind.x + a.rem.x, y: ind.y + a.rem.y }, ms);
}

/**
 * Atualiza a magnetização que fica na amostra (memória do ferro): o aço
 * guarda boa parte dela; o ferro doce, quase nada. Acima da temperatura
 * de Curie, tudo se desfaz.
 */
export function atualizarRemanencia(a, b) {
  const { classe } = comportamento(a);
  if (classe !== 'ferro') {
    a.rem = { x: 0, y: 0 };
    return;
  }
  const ind = magnetizacaoInduzida(a, b);
  const f = REMANENCIA[a.tipoFerro] ?? 0;
  if (Math.hypot(ind.x, ind.y) * f > Math.hypot(a.rem.x, a.rem.y)) a.rem = { x: ind.x * f, y: ind.y * f };
}

/** Fração da saturação (0 a 1) — para desenhar os domínios. */
export function fracaoAlinhada(a, b) {
  const { classe, ms } = comportamento(a);
  if (classe !== 'ferro' || !(ms > 0)) return 0;
  const m = magnetizacao(a, b);
  return Math.min(1, Math.hypot(m.x, m.y) / ms);
}

/** Força (N) sobre um dipolo m (A·m²) no ponto (x, y): F = (m·∇)B. */
export function forcaNoDipolo(m, campo, x, y, h = 2e-4) {
  const bxp = campo(x + h, y);
  const bxm = campo(x - h, y);
  const byp = campo(x, y + h);
  const bym = campo(x, y - h);
  const dBdx = { x: (bxp.bx - bxm.bx) / (2 * h), y: (bxp.by - bxm.by) / (2 * h) };
  const dBdy = { x: (byp.bx - bym.bx) / (2 * h), y: (byp.by - bym.by) / (2 * h) };
  return { x: m.x * dBdx.x + m.y * dBdy.x, y: m.x * dBdx.y + m.y * dBdy.y };
}

/** O efeito desta amostra é ampliado (paramagnética ou diamagnética)? */
export function ehAmpliado(a) {
  const { classe } = comportamento(a);
  return classe === 'para' || classe === 'dia';
}

/**
 * Força magnética (N) sobre uma esfera de raio `raio` no ponto (x, y).
 * `ampliar`: multiplica a dos para e diamagnéticos por FATOR_AMPLIACAO.
 */
export function forcaMagnetica(a, campo, x, y, { ampliar = false, raio = RAIO_AMOSTRA } = {}) {
  const M = magnetizacao(a, campo(x, y));
  const V = volumeEsfera(raio);
  const f = forcaNoDipolo({ x: M.x * V, y: M.y * V }, campo, x, y);
  const k = ampliar && ehAmpliado(a) ? FATOR_AMPLIACAO : 1;
  return { x: f.x * k, y: f.y * k };
}

// ------------------------------------------------------------ ímãs

/** Campo (T) de cargas magnéticas pontuais { x, y, z, q } no plano z = 0. */
function campoDeCargas(cargas, x, y) {
  let bx = 0;
  let by = 0;
  for (const c of cargas) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy + c.z * c.z;
    const k = c.q / (r2 * Math.sqrt(r2));
    bx += k * dx;
    by += k * dy;
  }
  const f = MU0 / (4 * Math.PI);
  return { bx: bx * f, by: by * f };
}

/** Eletroímã: núcleo de ferro deitado, com o polo Norte (face da direita) em x = 0. */
export const ELETROIMA = {
  comprimento: 0.07,
  altura: 0.03,
  /** Campo a 5 mm da face Norte, por ampère (T/A): 1,2 T com 10 A. */
  campoPorAmpere: 0.12,
  corrente: { min: 0, max: 10, passo: 0.5, padrao: 4 },
  /** Bobina enrolada no núcleo (para o desenho e para as colisões). */
  bobina: { x0: -0.06, x1: -0.012, altura: 0.046 },
};

/** Cargas de uma face quadrada (grade 5 × 5), para o campo não ficar infinito junto à face. */
function cargasDaFace(xFace, q, lado) {
  const n = 5;
  const lista = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      lista.push({ x: xFace, y: (lado * (i - 2)) / 5, z: (lado * (j - 2)) / 5, q: q / (n * n) });
    }
  }
  return lista;
}

const RECUO_POLO = 0.002;
function cargasDoEletroima(q) {
  const L = ELETROIMA.comprimento;
  const lado = ELETROIMA.altura;
  return [...cargasDaFace(-RECUO_POLO, q, lado), ...cargasDaFace(-L + RECUO_POLO, -q, lado)];
}
// carga (A·m) por ampère, ajustada para dar `campoPorAmpere` a 5 mm da face
const CARGA_POR_AMPERE = ELETROIMA.campoPorAmpere / campoDeCargas(cargasDoEletroima(1), 0.005, 0).bx;

/** Campo do eletroímã (função de x, y) com a corrente `i` (A). */
export function campoDoEletroima(i) {
  const cargas = cargasDoEletroima(CARGA_POR_AMPERE * i);
  return (x, y) => campoDeCargas(cargas, x, y);
}

/** O ponto está dentro do eletroímã (núcleo ou bobina)? */
export function dentroDoEletroima(x, y, folga = 0) {
  const { comprimento, altura, bobina } = ELETROIMA;
  const nucleo = x >= -comprimento - folga && x <= folga && Math.abs(y) <= altura / 2 + folga;
  const enrolamento = x >= bobina.x0 - folga && x <= bobina.x1 + folga && Math.abs(y) <= bobina.altura / 2 + folga;
  return nucleo || enrolamento;
}

/** Esfera de raio r em (x, y) encosta no eletroímã? */
export function esferaTocaEletroima(x, y, r) {
  const { comprimento, altura, bobina } = ELETROIMA;
  const toca = (x0, x1, h) => {
    const cx = Math.max(x0, Math.min(x1, x));
    const cy = Math.max(-h / 2, Math.min(h / 2, y));
    return Math.hypot(x - cx, y - cy) < r;
  };
  return toca(-comprimento, 0, altura) || toca(bobina.x0, bobina.x1, bobina.altura);
}

/** Ímã de neodímio em disco (para o supercondutor), deitado, com o polo Norte em cima (y = 0). */
export const IMA_DISCO = { raio: 0.02, espessura: 0.015, br: 1.2 };

function cargasDoDisco(q) {
  const { raio, espessura } = IMA_DISCO;
  const pontos = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const px = raio * (-1 + (2 * i + 1) / n);
      const pz = raio * (-1 + (2 * j + 1) / n);
      if (px * px + pz * pz <= raio * raio) pontos.push({ x: px, z: pz });
    }
  }
  const recuo = 0.0015;
  return [
    ...pontos.map((p) => ({ x: p.x, y: recuo, z: p.z, q: q / pontos.length })),
    ...pontos.map((p) => ({ x: p.x, y: espessura - recuo, z: p.z, q: -q / pontos.length })),
  ];
}

/** Campo no eixo de um cilindro magnetizado (fórmula exata), a uma altura h acima da face. */
export function campoNoEixoDoDisco(h) {
  const { raio: R, espessura: t, br } = IMA_DISCO;
  return (br / 2) * ((h + t) / Math.hypot(h + t, R) - h / Math.hypot(h, R));
}
const CARGA_DISCO = (() => {
  const b1 = campoDeCargas(cargasDoDisco(1), 0, -0.005);
  return campoNoEixoDoDisco(0.005) / -b1.by;
})();
const CARGAS_DISCO = cargasDoDisco(CARGA_DISCO);

/** Campo do ímã em disco (o Norte em cima: acima dele, o campo aponta para cima, −y). */
export function campoDoDisco(x, y) {
  return campoDeCargas(CARGAS_DISCO, x, y);
}

export function dentroDoDisco(x, y) {
  return Math.abs(x) <= IMA_DISCO.raio && y >= 0 && y <= IMA_DISCO.espessura;
}

// ------------------------------------------------- campo com as amostras

/**
 * Esfera magnetizada: { x, y, raio, M: {x, y}, super }. Fora dela, o campo
 * é o de um dipolo m = M·V; dentro, é o campo externo mais (2/3)μ0·M. No
 * supercondutor, o campo dentro é nulo.
 */
export function esferaDaAmostra(a, campoIma, pos, raio = RAIO_AMOSTRA) {
  const M = magnetizacao(a, campoIma(pos.x, pos.y));
  return { x: pos.x, y: pos.y, raio, M, super: comportamento(a).classe === 'super' };
}

/** Campo total (ímã + amostras magnetizadas). */
export function campoComAmostras(campoIma, esferas) {
  const pre = esferas.map((e) => {
    const V = volumeEsfera(e.raio);
    return { ...e, m: { x: e.M.x * V, y: e.M.y * V } };
  });
  const k = MU0 / (4 * Math.PI);
  return (x, y) => {
    const b = campoIma(x, y);
    let bx = b.bx;
    let by = b.by;
    for (const e of pre) {
      const dx = x - e.x;
      const dy = y - e.y;
      const r2 = dx * dx + dy * dy;
      if (r2 < e.raio * e.raio) {
        if (e.super) return { bx: 0, by: 0 }; // efeito Meissner: nada de campo dentro
        bx += (2 / 3) * MU0 * e.M.x;
        by += (2 / 3) * MU0 * e.M.y;
      } else {
        const r = Math.sqrt(r2);
        const mr = (e.m.x * dx + e.m.y * dy) / r2;
        const f = k / (r2 * r);
        bx += f * (3 * mr * dx - e.m.x);
        by += f * (3 * mr * dy - e.m.y);
      }
    }
    return { bx, by };
  };
}

// ------------------------------------------------------------ pêndulo

/** Posição (m) do centro da amostra pendurada. Apoio em (px, −L). */
export function posicaoAmostra(a) {
  return {
    x: a.px + COMPRIMENTO_FIO * Math.sin(a.theta),
    y: -COMPRIMENTO_FIO + COMPRIMENTO_FIO * Math.cos(a.theta),
  };
}

export const massaAmostra = (a, raio = RAIO_AMOSTRA) => MATERIAIS[a.material].densidade * volumeEsfera(raio);

const AMORTECIMENTO = 1.2; // 1/s
const OMEGA_MAX = 40; // rad/s

/**
 * Avança o pêndulo de `dt` segundos. `campoIma`: campo do ímã.
 * Ao encostar no ímã, a amostra para ali (e pode ficar grudada).
 */
export function passoPendulo(a, campoIma, dt, { ampliar = true } = {}) {
  const pos = posicaoAmostra(a);
  atualizarRemanencia(a, campoIma(pos.x, pos.y));
  const F = forcaMagnetica(a, campoIma, pos.x, pos.y, { ampliar });
  const m = massaAmostra(a);
  const tx = Math.cos(a.theta);
  const ty = -Math.sin(a.theta);
  const alfa = (-G * Math.sin(a.theta) + (F.x * tx + F.y * ty) / m) / COMPRIMENTO_FIO - AMORTECIMENTO * a.omega;
  a.omega = Math.max(-OMEGA_MAX, Math.min(OMEGA_MAX, a.omega + alfa * dt));
  const novo = Math.max(-1.45, Math.min(1.45, a.theta + a.omega * dt));
  const toca = (th) => {
    const p = { x: a.px + COMPRIMENTO_FIO * Math.sin(th), y: -COMPRIMENTO_FIO * (1 - Math.cos(th)) };
    return esferaTocaEletroima(p.x, p.y, RAIO_AMOSTRA);
  };
  if (toca(novo)) {
    // chega até encostar (busca pelo ângulo do contato) e para
    let livre = a.theta;
    let bate = novo;
    if (toca(livre)) livre = Math.min(1.45, a.theta + 0.05);
    for (let i = 0; i < 20; i++) {
      const meio = (livre + bate) / 2;
      if (toca(meio)) bate = meio;
      else livre = meio;
    }
    a.theta = livre;
    a.omega = 0;
    a.contato = true;
  } else {
    a.theta = novo;
    a.contato = false;
  }
  return F;
}

/** O menor x do apoio para a amostra parada (fio na vertical) não encostar no ímã. */
export const APOIO_MINIMO = RAIO_AMOSTRA + 0.001;

// ------------------------------------------------ levitação (supercondutor)

/** Esfera supercondutora acima do ímã em disco. */
export const ESFERA_SUPER = { raio: 0.01 };

/**
 * Força vertical (N, positiva para cima) sobre a esfera supercondutora com
 * o centro a uma altura `h` acima da face do ímã.
 */
export function forcaLevitacao(a, h, { raio = ESFERA_SUPER.raio } = {}) {
  const F = forcaMagnetica(a, campoDoDisco, 0, -h, { raio });
  return -F.y;
}

/** Avança a esfera supercondutora (estado { h, v }, h = altura do centro). */
export function passoLevitacao(a, estado, dt) {
  const raio = ESFERA_SUPER.raio;
  const massa = massaAmostra(a, raio);
  const F = forcaLevitacao(a, estado.h);
  const acel = F / massa - G - 3 * estado.v;
  estado.v += acel * dt;
  estado.h += estado.v * dt;
  if (estado.h <= raio) {
    estado.h = raio; // apoiada no ímã
    if (estado.v < 0) estado.v = 0;
  }
  return F;
}

/** Altura de equilíbrio (m) do centro da esfera, ou null se ela não levita. */
export function alturaDeEquilibrio(a) {
  const raio = ESFERA_SUPER.raio;
  const peso = massaAmostra(a, raio) * G;
  if (forcaLevitacao(a, raio) <= peso) return null;
  let baixo = raio;
  let alto = 0.2;
  if (forcaLevitacao(a, alto) > peso) return alto;
  for (let i = 0; i < 60; i++) {
    const meio = (baixo + alto) / 2;
    if (forcaLevitacao(a, meio) > peso) baixo = meio;
    else alto = meio;
  }
  return (baixo + alto) / 2;
}

// ------------------------------------------- levitação (grafite pirolítico)

/**
 * Grade de cubos de neodímio com os polos alternados (N, S, N, S...).
 * Acima dela, o campo cai como B = B0·e^(−k·z), com k = π / lado.
 */
export const GRADE_NEODIMIO = { lado: 0.005, b0: 0.6, cubos: 12 };
/** Placa fina que fica sobre a grade. */
export const PLACA = { espessura: 0.0005, largura: 0.03 };
export const MATERIAIS_PLACA = ['grafite', 'bismuto', 'cobre', 'aluminio'];

const kGrade = () => Math.PI / GRADE_NEODIMIO.lado;

/**
 * Força magnética por área (N/m², positiva para cima) sobre a placa com a
 * face de baixo a uma altura `z` (m) da grade: a força por volume
 * (χ/2μ0)·∇(B²), somada na espessura da placa.
 */
export function pressaoNaPlaca(chi, z, espessura = PLACA.espessura) {
  const k = kGrade();
  const { b0 } = GRADE_NEODIMIO;
  return ((-chi * b0 * b0) / (2 * MU0)) * Math.exp(-2 * k * z) * (1 - Math.exp(-2 * k * espessura));
}

/** Peso por área da placa (N/m²). */
export function pesoPorAreaPlaca(material, espessura = PLACA.espessura) {
  return MATERIAIS[material].densidade * G * espessura;
}

/** Altura (m) em que a placa levita, ou null se ela não levita. */
export function alturaPlaca(material) {
  const chi = MATERIAIS[material].chi;
  const f0 = pressaoNaPlaca(chi, 0);
  const w = pesoPorAreaPlaca(material);
  if (!(f0 > w)) return null;
  return Math.log(f0 / w) / (2 * kGrade());
}

/** Avança a placa (estado { z, v }). */
export function passoPlaca(material, estado, dt) {
  const chi = MATERIAIS[material].chi;
  const massaPorArea = MATERIAIS[material].densidade * PLACA.espessura;
  const acel = (pressaoNaPlaca(chi, estado.z) - pesoPorAreaPlaca(material)) / massaPorArea - 40 * estado.v;
  estado.v += acel * dt;
  estado.z += estado.v * dt;
  if (estado.z <= 0) {
    estado.z = 0;
    if (estado.v < 0) estado.v = 0;
  }
}
