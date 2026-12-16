/**
 * Cena "Materiais no campo magnético" (módulo Campo Magnético).
 *
 * Uma bancada de laboratório vista de lado: um ímã (de neodímio, que se
 * arrasta para perto ou para longe, ou um eletroímã) e, ao lado do polo
 * Norte, uma amostra esférica pendurada por um fio num suporte. Ao ligar o
 * campo, o fio se inclina para o ímã (atraída), para longe dele (repelida)
 * ou quase nada; um selo grande mostra o resultado.
 *
 * O menu de materiais também leva a outras montagens:
 *  - Comparar 4 materiais: ferro, alumínio, bismuto e supercondutor, em
 *    quatro bancadas iguais lado a lado (no celular, uma por vez);
 *  - Grafite pirolítico levitando sobre uma grade de ímãs de neodímio;
 *  - Supercondutor levitando sobre um ímã (efeito Meissner).
 *
 * Toda a física está em fisica.js; aqui ficam o estado, o desenho e os
 * controles. A física é feita no referencial do ímã (face Norte em x = 0);
 * na tela, a bancada (suporte e amostra) fica parada e é o ímã que se move.
 */
import {
  CAMPO_NA_FACE_NEODIMIO,
  CLIPE,
  COMPRIMENTO_FIO,
  ELETROIMA,
  ESFERA_SUPER,
  FATOR_AMPLIACAO,
  G,
  IMA_DISCO,
  IMA_NEODIMIO,
  MATERIAIS,
  MATERIAIS_PLACA,
  ORDEM_MATERIAIS,
  RAIO_AMOSTRA,
  TEMPERATURA_SUPER,
  alturaDeEquilibrio,
  alturaPlaca,
  campoComAmostras,
  campoDoDisco,
  campoDoEletroima,
  campoDoNeodimio,
  clipeGrudado,
  comportamento,
  criarAmostra,
  dentroDoDisco,
  dentroDoEletroima,
  dentroDoNeodimio,
  ehAmpliado,
  ehFerromagnetico,
  esferaDaAmostra,
  esferaTocaEletroima,
  esferaTocaNeodimio,
  forcaAbaixoDeTc,
  forcaLevitacao,
  forcaMagnetica,
  forcaNoClipe,
  fracaoAlinhada,
  magnetizacao,
  massaAmostra,
  mensagemCurie,
  passoLevitacao,
  passoPendulo,
  passoPlaca,
  posicaoAmostra,
  temperaturaDeReferencia,
  tocaNoAngulo,
  trocarMaterial,
} from './fisica.js';
import {
  AVISO_AMPLIADO,
  AVISO_TAMANHO_REAL,
  DESCRICOES,
  NOTA_CLIPE,
  NOTA_MODELO,
  NOTA_NEODIMIO,
  PERGUNTA,
  RESPOSTA,
  mensagemPassouCurie,
} from './textos.js';
import {
  BANCADA,
  desenharApoioEletroima,
  desenharAviso,
  desenharClipe,
  desenharEletroima,
  desenharEsfera,
  desenharForca,
  desenharForcaAoLado,
  desenharGaussimetro,
  desenharGradeNeodimio,
  desenharImaDisco,
  desenharLupa,
  desenharMacarico,
  desenharMesa,
  desenharNeodimio,
  desenharPedestal,
  desenharPendulo,
  desenharPlaca,
  desenharReferencia,
  desenharSelo,
  desenharSuporte,
  desenharTermometro,
  desenharTexto,
  nomeDaAmostra,
  paraTela,
  posicaoLupa,
} from './desenho.js';
import { distribuirSementes, tracarLinha } from '../campo-magnetico/linhas.js';
import { CORES, desenharLinhas } from '../campo-magnetico/desenho.js';
import { ehCelular, htmlAlcaPainel, ligarAlcaPainel } from '../../tela.js';

/** Os quatro materiais de "Comparar 4 materiais". */
const COMPARAR = ['ferro', 'aluminio', 'bismuto', 'supercondutor'];
/** Nomes nas abas do celular (uma bancada por vez). */
const NOMES_ESTACAO = ['Ferro', 'Alumínio', 'Bismuto', 'Super&shy;condutor'];
/** Altura (px) da faixa das abas dos materiais, no celular. */
const FAIXA_ESTACOES = 52;
/** Faixa (m) da distância entre a face Norte do ímã e o ponto de apoio do fio. */
const DISTANCIA = IMA_NEODIMIO.distancia;
/** Distância em que a bancada aparece no lugar "de referência" da tela. */
const PX_REF = DISTANCIA.padrao;
/** Temperatura do nitrogênio líquido (°C e K). */
const NITROGENIO_C = -196;
const NITROGENIO_K = 77;
/** Abaixo disto (graus), o desvio do fio quase não se vê: "QUASE NADA". */
export const LIMIAR_GRAUS = 1;
/** Regiões do mundo (m) mostradas em cada vista (com a bancada em PX_REF). */
const MUNDO = {
  bancada: { x0: PX_REF - 0.115, x1: PX_REF + BANCADA.haste + 0.02, y0: -0.125, y1: 0.056 },
  estacao: { x0: PX_REF - 0.06, x1: PX_REF + BANCADA.haste + 0.012, y0: -0.16, y1: 0.052 },
  super: { x0: -0.075, x1: 0.075, y0: -0.095, y1: 0.03 },
  grafite: { x0: -0.036, x1: 0.036, y0: -0.018, y1: 0.012 },
};
/** No desenho da placa de grafite, a altura é ampliada este tanto. */
const EXAGERO_PLACA = 4;
const PASSO_FISICA = 0.002; // s

const fmt = (casas) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
const f1 = fmt(1);
const f2 = fmt(2);
const sig = (v) => new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 3 }).format(v);

/** Campo (T) com a unidade mais cômoda. */
export function formatarCampoT(b) {
  if (b >= 1) return `${sig(b)} T`;
  if (b >= 1e-3) return `${sig(b * 1e3)} mT`;
  return `${sig(b * 1e6)} µT`;
}
/** Força (N) com a unidade mais cômoda. */
export function formatarForca(f) {
  if (f >= 1) return `${sig(f)} N`;
  if (f >= 1e-3) return `${sig(f * 1e3)} mN`;
  if (f >= 1e-6) return `${sig(f * 1e6)} µN`;
  return `${sig(f * 1e9)} nN`;
}

const SOBRESCRITOS = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** Força sempre em newtons: "0,23 N" ou, se pequena, "2,3 × 10⁻³ N". */
export function formatarNewtons(f) {
  if (!(f > 0)) return '0 N';
  if (f >= 0.01) return `${sig(f)} N`;
  let e = Math.floor(Math.log10(f));
  let m = f / 10 ** e;
  if (Number(m.toFixed(1)) >= 10) {
    m /= 10;
    e += 1;
  }
  const exp = String(e)
    .split('')
    .map((c) => SOBRESCRITOS[c])
    .join('');
  return `${f1.format(m)} × 10${exp} N`;
}

/**
 * Resultado para o selo: 'atraida', 'repelida' ou 'nada'. Pela força
 * horizontal (o ímã fica à esquerda, em x < 0) comparada ao peso: o fio
 * pararia inclinado de atan(F/P); abaixo de LIMIAR_GRAUS, quase nada.
 * Encostada no ímã, está atraída.
 */
export function resultadoDaForca(F, peso, contato = false) {
  if (contato) return 'atraida';
  const graus = (Math.atan2(Math.abs(F.x), peso) * 180) / Math.PI;
  if (!(graus >= LIMIAR_GRAUS)) return 'nada';
  return F.x < 0 ? 'atraida' : 'repelida';
}

/** Chave do texto "O que está acontecendo?" de um material. */
const chaveDescricao = (material) => {
  const c = MATERIAIS[material].classe;
  return c === 'ferro' ? 'ferro' : c === 'super' ? 'super' : c;
};

const opcoesMateriais = (lista) => lista.map((m) => `<option value="${m}">${MATERIAIS[m].nome}</option>`).join('');

const MONTAGENS = [
  ['comparar', 'Comparar 4 materiais'],
  ['grafite', 'Grafite pirolítico levitando'],
  ['super', 'Supercondutor levitando'],
];

export function montarMateriais(raiz) {
  raiz.innerHTML = `
    <section class="simulacao cena-mt" aria-labelledby="titulo-mt">
      <header class="barra-topo">
        <a class="voltar" href="#/campo-magnetico">← Campo Magnético</a>
        <h1 id="titulo-mt">Materiais no campo magnético</h1>
        <button type="button" class="botao pequeno secundario botao-info" data-acao="info" aria-label="O que está acontecendo?">ⓘ<span class="longo"> O que está acontecendo?</span></button>
      </header>
      <div class="rm-corpo">
        <div class="rm-area">
          <canvas tabindex="0" aria-label="Bancada de laboratório: um ímã e uma amostra pendurada por um fio num suporte. Arraste o ímã (ou use as setas do teclado) para aproximá-lo ou afastá-lo."></canvas>
          <div class="mt-estacoes" role="group" aria-label="Material mostrado">
            <button type="button" class="seta-estacao" data-acao="estacao-anterior" aria-label="Material anterior">‹</button>
            <div class="abas-estacao" role="tablist" aria-label="Materiais">
              ${NOMES_ESTACAO.map((nome, i) => `<button type="button" role="tab" class="aba" data-estacao="${i}" aria-selected="${i === 0}">${nome}</button>`).join('')}
            </div>
            <button type="button" class="seta-estacao" data-acao="estacao-seguinte" aria-label="Próximo material">›</button>
          </div>
        </div>
        <aside class="rm-painel mt-painel">
          ${htmlAlcaPainel()}
          <div class="rm-controles">
            <label class="mt-campo">
              <span>Material</span>
              <select data-acao="material">
                <optgroup label="Amostra pendurada">${opcoesMateriais(ORDEM_MATERIAIS)}</optgroup>
                <optgroup label="Outras montagens">${MONTAGENS.map(([id, nome]) => `<option value="modo:${id}">${nome}</option>`).join('')}</optgroup>
              </select>
            </label>
            <label class="mt-campo" data-mostrar="fonte">
              <span>Fonte</span>
              <select data-acao="fonte">
                <option value="neodimio">Ímã de neodímio</option>
                <option value="eletroima">Eletroímã</option>
              </select>
            </label>
            <label class="controle-deslizante" data-mostrar="distancia">
              <span>Distância</span>
              <input type="range" min="${DISTANCIA.min}" max="${DISTANCIA.max}" step="${DISTANCIA.passo}" value="${DISTANCIA.padrao}" data-acao="distancia" aria-label="Distância do ímã ao fio (cm)">
              <output data-saida="distancia"></output>
            </label>
            <div class="mt-linha mt-corrente" data-mostrar="corrente">
              <label class="controle-deslizante">
                <span>Corrente</span>
                <input type="range" min="${ELETROIMA.corrente.min}" max="${ELETROIMA.corrente.max}" step="${ELETROIMA.corrente.passo}" value="${ELETROIMA.corrente.padrao}" data-acao="corrente" aria-label="Corrente no eletroímã (A)">
                <output data-saida="corrente"></output>
              </label>
              <button type="button" class="botao pequeno" data-acao="ligar" aria-pressed="true">Desligar</button>
            </div>
            <div class="mt-temperatura" data-mostrar="temperatura">
              <label class="controle-deslizante">
                <span>Temperatura</span>
                <input type="range" data-acao="temperatura" aria-label="Temperatura da amostra">
                <output data-saida="temperatura"></output>
              </label>
              <div class="mt-linha">
                <button type="button" class="botao pequeno secundario" data-acao="macarico"></button>
                <button type="button" class="botao pequeno secundario" data-acao="nitrogenio">❄ Nitrogênio líquido</button>
              </div>
            </div>
            <div class="mt-linha" data-mostrar="tipo-ferro" role="group" aria-label="Tipo de ferro">
              <button type="button" class="botao pequeno secundario" data-acao="ferro-doce" aria-pressed="true">Ferro doce</button>
              <button type="button" class="botao pequeno secundario" data-acao="aco" aria-pressed="false">Aço</button>
              <button type="button" class="botao pequeno secundario" data-acao="desmagnetizar" data-mostrar="desmagnetizar">Desmagnetizar</button>
            </div>
            <div class="mt-linha" data-mostrar="placa">
              <label class="mt-campo">
                <span>Placa de</span>
                <select data-acao="material-placa">${opcoesMateriais(MATERIAIS_PLACA)}</select>
              </label>
              <button type="button" class="botao pequeno secundario" data-acao="soltar-placa">↓ Soltar de cima</button>
            </div>
            <button type="button" class="opcao-menu" data-mostrar="tamanho-real" data-acao="tamanho-real" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Tamanho real (sem ampliar ${FATOR_AMPLIACAO}×)</button>
            <button type="button" class="opcao-menu" data-mostrar="linhas" data-acao="linhas" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Linhas de campo</button>
            <button type="button" class="opcao-menu" data-mostrar="gaussimetro" data-acao="gaussimetro" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Gaussímetro</button>
            <button type="button" class="opcao-menu" data-mostrar="dentro" data-acao="dentro" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Ver por dentro</button>
          </div>
          <p class="mt-aviso" data-saida="aviso" hidden></p>
          <p class="mt-leitura" data-saida="leitura" aria-live="polite"></p>
          <p class="rm-rodape-painel" aria-hidden="true">${NOTA_MODELO}</p>
        </aside>
      </div>
      <p class="rm-rodape">${NOTA_MODELO}</p>
      <dialog class="janela-info" aria-labelledby="titulo-info">
        <div class="caixa-info">
          <button type="button" class="fechar" data-acao="fechar-info" aria-label="Fechar">✕</button>
          <div class="texto-info"></div>
          <div class="rodape-info"><button type="button" class="botao" data-acao="fechar-info">Fechar</button></div>
        </div>
      </dialog>
    </section>
  `;

  const $ = (sel) => raiz.querySelector(sel);
  const saida = (nome) => $(`[data-saida="${nome}"]`);
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const janelaInfo = $('.janela-info');

  // ---- Estado ----
  const criarComparacao = (px) => COMPARAR.map((m) => criarAmostra(m, px));
  const levitante = criarAmostra('supercondutor');
  const estado = {
    modo: 'pendulo', // 'pendulo', 'comparar', 'grafite' ou 'super'
    fonte: 'neodimio', // 'neodimio' ou 'eletroima'
    corrente: ELETROIMA.corrente.padrao,
    ligado: true,
    distancia: DISTANCIA.padrao,
    ampliar: true,
    linhas: false,
    gaussimetro: false,
    dentro: false,
    amostra: criarAmostra('ferro', DISTANCIA.padrao),
    comparacao: criarComparacao(DISTANCIA.padrao),
    // sonda do gaussímetro: na bancada, em relação a ela (como se o fio estivesse em PX_REF)
    sonda: { pendulo: { x: PX_REF + 0.024, y: 0.016 }, super: { x: 0.035, y: -0.03 } },
    placa: { material: 'grafite', z: alturaPlaca('grafite') ?? 0, v: 0 },
    levitacao: { amostra: levitante, h: alturaDeEquilibrio(levitante) ?? ESFERA_SUPER.raio, v: 0 },
  };
  let estacao = 0; // no celular, "Comparar" mostra um material por vez
  let largura = 0;
  let altura = 0;
  let desmontado = false;
  let ultimoQuadro = performance.now();
  let ultimaLeitura = 0;
  let arrasto = null;
  let vistas = [];
  let textoInfo = '';
  /** Linhas de campo por vista: { chave, linhas, quando }. */
  const cacheLinhas = new Map();
  /** Força atual sobre cada amostra (N), pelo id. */
  const forcas = new Map();

  let campoEletroima = campoDoEletroima(estado.corrente);
  const pendurada = () => estado.modo === 'pendulo' || estado.modo === 'comparar';
  const amostrasAtivas = () => (estado.modo === 'pendulo' ? [estado.amostra] : estado.modo === 'comparar' ? estado.comparacao : []);
  /** A amostra de que falam o painel e as leituras. */
  const amostraFocada = () =>
    estado.modo === 'pendulo' ? estado.amostra : estado.modo === 'comparar' && ehCelular() ? estado.comparacao[estacao] : null;

  /** A fonte do campo: o campo, a forma (para o contato) e o "dentro". */
  function fonte() {
    if (estado.fonte === 'neodimio') {
      return { campo: campoDoNeodimio, toca: esferaTocaNeodimio, dentro: dentroDoNeodimio, alturaFace: IMA_NEODIMIO.altura, ativo: true };
    }
    return {
      campo: campoEletroima,
      toca: esferaTocaEletroima,
      dentro: dentroDoEletroima,
      alturaFace: ELETROIMA.altura,
      ativo: estado.ligado && estado.corrente > 0,
    };
  }
  const correnteEfetiva = () => (estado.ligado ? estado.corrente : 0);
  const atualizarEletroima = () => {
    campoEletroima = campoDoEletroima(correnteEfetiva());
  };

  /**
   * Se a amostra ficou "dentro" do ímã (ele foi aproximado ou trocado), ela
   * é empurrada até encostar nele.
   */
  function desencostar(a) {
    const { toca } = fonte();
    if (!tocaNoAngulo(a, a.theta, toca)) return;
    let livre = 0;
    let bate = a.theta;
    if (tocaNoAngulo(a, livre, toca)) return;
    for (let i = 0; i < 24; i++) {
      const meio = (livre + bate) / 2;
      if (tocaNoAngulo(a, meio, toca)) bate = meio;
      else livre = meio;
    }
    a.theta = livre;
    a.omega = 0;
    a.contato = true;
  }

  function mudarDistancia(d) {
    estado.distancia = Math.max(DISTANCIA.min, Math.min(DISTANCIA.max, d));
    for (const a of [estado.amostra, ...estado.comparacao]) {
      a.px = estado.distancia;
      desencostar(a);
    }
  }

  // ---- Vistas (onde cada parte aparece no canvas) ----
  function ajustar(caixa, mundo, margem = 8) {
    const dx = mundo.x1 - mundo.x0;
    const dy = mundo.y1 - mundo.y0;
    const escala = Math.max(1e-6, Math.min((caixa.w - 2 * margem) / dx, (caixa.h - 2 * margem) / dy));
    return {
      x0: mundo.x0,
      y0: mundo.y0,
      escala,
      ox: caixa.x + (caixa.w - dx * escala) / 2,
      oy: caixa.y + (caixa.h - dy * escala) / 2,
      mundo,
      caixa,
    };
  }

  /**
   * A região do mundo, deslocada para a bancada ficar parada na tela; se o
   * ímã for afastado demais, a vista se abre para a esquerda (para ele não
   * sumir).
   */
  function deslocar(m) {
    const d = estado.distancia;
    const L = estado.fonte === 'neodimio' ? IMA_NEODIMIO.comprimento + 0.004 : ELETROIMA.comprimento;
    const x0 = Math.min(m.x0, PX_REF - d - L - 0.012);
    return { ...m, x0: x0 + d - PX_REF, x1: m.x1 + d - PX_REF };
  }

  function calcularVistas() {
    const tudo = { x: 0, y: 0, w: largura, h: altura };
    if (estado.modo === 'pendulo') return [{ tipo: 'bancada', ...ajustar(tudo, deslocar(MUNDO.bancada)), amostra: estado.amostra }];
    if (estado.modo === 'super') return [{ tipo: 'super', ...ajustar(tudo, MUNDO.super) }];
    if (estado.modo === 'grafite') return [{ tipo: 'grafite', ...ajustar(tudo, MUNDO.grafite, 14) }];
    // comparar: no celular, uma bancada por vez, embaixo das abas dos materiais
    if (ehCelular()) {
      const caixa = { x: 0, y: FAIXA_ESTACOES, w: largura, h: Math.max(1, altura - FAIXA_ESTACOES) };
      return [{ tipo: 'estacao', ...ajustar(caixa, deslocar(MUNDO.estacao), 4), caixa, amostra: estado.comparacao[estacao], indice: estacao, celular: true }];
    }
    const w = largura / 4;
    return estado.comparacao.map((a, i) => {
      const caixa = { x: i * w, y: 0, w, h: altura };
      return { tipo: 'estacao', ...ajustar(caixa, deslocar(MUNDO.estacao), 6), caixa, amostra: a, indice: i };
    });
  }

  const paraMundo = (v, px, py) => ({ x: v.x0 + (px - v.ox) / v.escala, y: v.y0 + (py - v.oy) / v.escala });
  /** Sonda do gaussímetro em coordenadas do mundo. */
  const sondaNoMundo = () =>
    estado.modo === 'super'
      ? estado.sonda.super
      : { x: estado.sonda.pendulo.x + estado.distancia - PX_REF, y: estado.sonda.pendulo.y };

  // ---- Física ----
  /**
   * Clipe no pedestal: ao lado da amostra, do lado oposto ao ímã, sempre à
   * mesma distância dela (o pedestal acompanha a amostra).
   */
  function posicaoPedestal(a) {
    const p = posicaoAmostra(a);
    return { x: p.x + BANCADA.clipe, y: p.y };
  }

  /**
   * Teste do clipe (só com o ferro): no pedestal, ele pula para a amostra se
   * a força que o puxa para ela vencer o peso; grudado, fica enquanto a
   * força segurar.
   */
  function atualizarClipe(a) {
    if (a.material !== 'ferro') {
      a.clipePreso = false;
      return;
    }
    const { campo } = fonte();
    const pa = posicaoAmostra(a);
    if (a.clipePreso) {
      a.clipePreso = clipeGrudado(a, campo, pa);
      return;
    }
    const pc = posicaoPedestal(a);
    const F = forcaNoClipe(a, campo, pa, pc);
    const dx = pa.x - pc.x;
    const dy = pa.y - pc.y;
    const d = Math.hypot(dx, dy);
    if ((F.x * dx + F.y * dy) / d > CLIPE.massa * G) a.clipePreso = true;
  }

  function avancar(dt) {
    const f = fonte();
    let t = dt;
    while (t > 1e-9) {
      const h = Math.min(PASSO_FISICA, t);
      t -= h;
      if (pendurada()) {
        for (const a of amostrasAtivas()) forcas.set(a.id, passoPendulo(a, f.campo, h, { ampliar: estado.ampliar, toca: f.toca }));
      } else if (estado.modo === 'super') {
        if (!arrasto || arrasto.tipo !== 'levitacao') passoLevitacao(estado.levitacao.amostra, estado.levitacao, h);
      } else if (estado.modo === 'grafite') {
        if (!arrasto || arrasto.tipo !== 'placa') passoPlaca(estado.placa.material, estado.placa, h);
      }
    }
    if (estado.modo === 'pendulo') atualizarClipe(estado.amostra);
  }

  // ---- Linhas de campo ----
  /** Região das linhas: só entre o polo Norte e a amostra. */
  function regiaoDasLinhas(a) {
    const p = posicaoAmostra(a);
    return { x0: 0, x1: Math.max(p.x, a.px) + RAIO_AMOSTRA + 0.005, y0: -0.016, y1: 0.016 };
  }

  function campoDaBancada(a) {
    const { campo } = fonte();
    return campoComAmostras(campo, [esferaDaAmostra(a, campo, posicaoAmostra(a))]);
  }

  function calcularLinhasBancada(v) {
    const a = v.amostra;
    const f = fonte();
    if (!f.ativo) return [];
    const campo = campoDaBancada(a);
    const reg = regiaoDasLinhas(a);
    const n = 7;
    const opcoes = {
      passo: 2 / v.escala,
      maxPassos: 500,
      limites: { x0: reg.x0 - 0.002, x1: reg.x1 + 0.002, y0: reg.y0 - 0.004, y1: reg.y1 + 0.004 },
      parar: (x, y) => f.dentro(x, y),
    };
    const linhas = [];
    for (let i = 0; i < n; i++) {
      const y = -f.alturaFace / 2 + (f.alturaFace * (i + 0.5)) / n;
      linhas.push(tracarLinha(campo, 0.0008, y, 1, opcoes).pontos);
    }
    return linhas;
  }

  function contornoDisco() {
    const { raio, espessura } = IMA_DISCO;
    const d = 0.0015;
    const pts = [];
    const n = 16;
    for (let i = 0; i < n; i++) pts.push({ x: -raio + ((i + 0.5) * 2 * raio) / n, y: -d, nx: 0, ny: -1, l: (2 * raio) / n });
    for (let i = 0; i < 4; i++) {
      const y = ((i + 0.5) * espessura) / 8;
      pts.push({ x: -raio - d, y, nx: -1, ny: 0, l: espessura / 8 }, { x: raio + d, y, nx: 1, ny: 0, l: espessura / 8 });
    }
    return pts;
  }

  function campoDaLevitacao() {
    const lev = estado.levitacao;
    const pos = { x: 0, y: -lev.h };
    return campoComAmostras(campoDoDisco, [esferaDaAmostra(lev.amostra, campoDoDisco, pos, ESFERA_SUPER.raio)]);
  }

  function calcularLinhasSuper(v) {
    const campo = campoDaLevitacao();
    const contorno = contornoDisco();
    const pesos = contorno.map((p) => {
      const b = campo(p.x, p.y);
      return Math.max(0, b.bx * p.nx + b.by * p.ny) * p.l;
    });
    const m = v.mundo;
    const opcoes = {
      passo: 3 / v.escala,
      maxPassos: 1600,
      limites: { x0: m.x0 - 0.02, x1: m.x1 + 0.02, y0: m.y0 - 0.02, y1: m.y1 + 0.02 },
      parar: dentroDoDisco,
    };
    return distribuirSementes(contorno, pesos, 12).map((s) => {
      const frente = tracarLinha(campo, s.x, s.y, 1, opcoes).pontos;
      const tras = tracarLinha(campo, s.x, s.y, -1, opcoes).pontos;
      return [...tras.reverse(), ...frente.slice(1)];
    });
  }

  function chaveDaVista(v) {
    if (v.tipo === 'super') {
      const lev = estado.levitacao;
      return `s|${lev.h.toFixed(4)}|${comportamento(lev.amostra).classe}|${v.escala.toFixed(1)}`;
    }
    const a = v.amostra;
    return `${estado.fonte}|${correnteEfetiva()}|${v.escala.toFixed(1)}|${a.material}:${a.px.toFixed(4)}:${a.theta.toFixed(3)}:${comportamento(a).classe}:${a.tipoFerro}:${Math.round(Math.hypot(a.rem.x, a.rem.y) / 1e4)}`;
  }

  function linhasDaVista(v, agora, i) {
    const chave = chaveDaVista(v);
    const id = `${estado.modo}:${i}`;
    const c = cacheLinhas.get(id);
    if (c && c.chave === chave) return c.linhas;
    if (c && agora - c.quando < 140) return c.linhas; // não recalcula a cada quadro
    const linhas = v.tipo === 'super' ? calcularLinhasSuper(v) : calcularLinhasBancada(v);
    cacheLinhas.set(id, { chave, linhas, quando: agora });
    return linhas;
  }

  // ---- Desenho ----
  function redimensionar() {
    const caixa = canvas.parentElement.getBoundingClientRect();
    largura = Math.max(1, Math.floor(caixa.width));
    altura = Math.max(1, Math.floor(caixa.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cacheLinhas.clear();
  }

  function infoLupa(a, b) {
    const B = Math.hypot(b.bx, b.by);
    const M = magnetizacao(a, b);
    const k = estado.ampliar || estado.modo === 'super' ? 1 : 1 / FATOR_AMPLIACAO;
    return {
      b,
      fracao: fracaoAlinhada(a, b),
      angulo: Math.atan2(M.y, M.x),
      parcela: Math.min(0.6, 3 * B * k),
      amplitude: Math.min(1, (B / 0.15) * k),
      tempo: performance.now() / 1000,
    };
  }

  /** Resultado (selo) da amostra agora. */
  function resultado(a) {
    const F = forcas.get(a.id) ?? { x: 0, y: 0 };
    return resultadoDaForca(F, massaAmostra(a) * G, a.contato);
  }

  /** A temperatura da amostra foi mudada (mostra o termômetro)? */
  function temperaturaMudada(a) {
    if (ehFerromagnetico(a.material)) return a.temperaturaFerro !== MATERIAIS[a.material].temperatura.padrao;
    if (a.material === 'supercondutor') return a.temperaturaSuper !== TEMPERATURA_SUPER.padrao;
    return false;
  }

  /** Faixa do controle de temperatura da amostra: { min, max, unidade, valor }. */
  function faixaDeTemperatura(a) {
    if (ehFerromagnetico(a.material)) {
      const t = MATERIAIS[a.material].temperatura;
      return { min: Math.min(t.min, NITROGENIO_C), max: t.max, unidade: '°C', valor: a.temperaturaFerro, quente: t.max, frio: NITROGENIO_C };
    }
    return { min: TEMPERATURA_SUPER.min, max: TEMPERATURA_SUPER.max, unidade: 'K', valor: a.temperaturaSuper, quente: 120, frio: NITROGENIO_K };
  }

  /** O ferromagnético passou da temperatura de Curie? */
  const passouCurie = (a) => ehFerromagnetico(a.material) && comportamento(a).classe !== 'ferro';

  function desenharFonte(v, compacta) {
    const t = compacta ? 10 : Math.max(11, Math.min(15, 0.0042 * v.escala));
    if (estado.fonte === 'neodimio') {
      desenharNeodimio(ctx, v);
      const { comprimento, altura: h } = IMA_NEODIMIO;
      // no bloco de madeira: o campo junto à face N; à esquerda, o nome
      const meio = paraTela(v, -comprimento / 2, (h / 2 + BANCADA.mesa) / 2);
      const cor = '#3e2410';
      const tb = Math.min(t, (comprimento * v.escala) / 6.5);
      if (!compacta) desenharTexto(ctx, 'B na face N', meio.x, meio.y - tb * 0.7, { tamanho: tb, cor, contorno: false });
      desenharTexto(ctx, formatarCampoT(CAMPO_NA_FACE_NEODIMIO), meio.x, meio.y + (compacta ? 0 : tb * 0.7), { tamanho: tb + 1, peso: '800', cor, contorno: false });
      if (!compacta) {
        const esq = paraTela(v, -comprimento - 0.004, 0);
        desenharTexto(ctx, 'Ímã de', esq.x, esq.y - t * 0.6, { tamanho: t, alinhar: 'right' });
        desenharTexto(ctx, 'neodímio', esq.x, esq.y + t * 0.6, { tamanho: t, alinhar: 'right' });
      }
    } else {
      desenharApoioEletroima(ctx, v);
      desenharEletroima(ctx, v, correnteEfetiva());
      // na bobina
      const { bobina } = ELETROIMA;
      const meio = paraTela(v, (bobina.x0 + bobina.x1) / 2, 0);
      const op = { tamanho: t, peso: '800', cor: '#fff', contorno: false };
      desenharTexto(ctx, 'Eletroímã', meio.x, meio.y - t * 0.7, op);
      desenharTexto(ctx, estado.ligado ? `${f1.format(estado.corrente)} A` : 'desligado', meio.x, meio.y + t * 0.7, op);
    }
  }

  function desenharBancada(v, agora, i) {
    const a = v.amostra;
    const compacta = v.tipo === 'estacao';
    ctx.save();
    ctx.beginPath();
    ctx.rect(v.caixa.x, v.caixa.y, v.caixa.w, v.caixa.h);
    ctx.clip();
    desenharMesa(ctx, v);
    desenharFonte(v, compacta);
    const pos = posicaoAmostra(a);
    if (estado.linhas) {
      const reg = regiaoDasLinhas(a);
      const p0 = paraTela(v, reg.x0, reg.y0);
      const p1 = paraTela(v, reg.x1, reg.y1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      ctx.clip();
      ctx.globalAlpha = 0.85;
      desenharLinhas(ctx, linhasDaVista(v, agora, i).map((l) => l.map((p) => paraTela(v, p.x, p.y))));
      ctx.restore();
    }
    desenharSuporte(ctx, v, a.px);
    desenharReferencia(ctx, v, a, `${f1.format(Math.abs((a.theta * 180) / Math.PI))}°`);
    const r = RAIO_AMOSTRA * v.escala;
    // clipe (teste da memória do ferro)
    if (a.material === 'ferro' && !compacta) {
      const pc = posicaoPedestal(a);
      desenharPedestal(ctx, v, pc.x, pc.y + CLIPE.raio);
      const lugar = a.clipePreso ? { x: pos.x + RAIO_AMOSTRA + CLIPE.raio * 2, y: pos.y } : pc;
      desenharClipe(ctx, paraTela(v, lugar.x, lugar.y), v.escala);
    }
    const quente = !compacta && ehFerromagnetico(a.material) && a.temperaturaFerro > MATERIAIS[a.material].temperatura.padrao + 80;
    const c = desenharPendulo(ctx, v, a, pos, { nome: !compacta, minX: paraTela(v, 0, 0).x + 4, nomeAEsquerda: quente });
    // temperatura: termômetro, maçarico e a cor de metal em brasa
    const tempo = agora / 1000;
    if (!compacta && temperaturaMudada(a)) {
      const fx = faixaDeTemperatura(a);
      const xT = paraTela(v, a.px + 0.033, 0).x;
      const yTopo = paraTela(v, 0, -0.045).y;
      const yBase = paraTela(v, 0, BANCADA.mesa - 0.008).y;
      desenharTermometro(ctx, xT, yTopo, yBase, (fx.valor - fx.min) / (fx.max - fx.min), `${Math.round(fx.valor)} ${fx.unidade}`);
      if (quente) desenharMacarico(ctx, c, r, tempo);
    }
    // seta da força, acima da amostra, sem passar da face do ímã
    const F = forcas.get(a.id) ?? { x: 0, y: 0 };
    const faceX = paraTela(v, 0, 0).x + 6;
    desenharForcaAoLado(ctx, c, r, F, faceX, `F = ${formatarNewtons(Math.hypot(F.x, F.y))}`, compacta ? 11 : 13);
    if (estado.dentro) {
      const R = Math.max(24, Math.min(46, v.caixa.w * 0.1));
      const lupa = posicaoLupa(c, r, R, v.caixa);
      desenharLupa(ctx, lupa, R, a, c, infoLupa(a, fonte().campo(pos.x, pos.y)));
    }
    // selo do resultado
    const tipo = resultado(a);
    const ampliado = ehAmpliado(a);
    if (compacta) {
      // nome e selo logo acima do suporte
      const cx = v.caixa.x + v.caixa.w / 2;
      const tam = Math.max(13, Math.min(18, v.caixa.w * 0.075));
      const ySelo = paraTela(v, 0, BANCADA.topo).y - tam * 1.6;
      if (!v.celular) desenharTexto(ctx, MATERIAIS[a.material].nome, cx, ySelo - tam * 1.7, { tamanho: 14, peso: '800' });
      desenharSelo(ctx, cx, ySelo, tipo, tam);
      if (ampliado) desenharTexto(ctx, estado.ampliar ? `ampliado ${FATOR_AMPLIACAO}×` : 'tamanho real', cx, ySelo + tam * 1.3, { tamanho: 10, cor: '#6b6b6b' });
      // separação entre as bancadas
      if (!v.celular && v.indice > 0) {
        ctx.save();
        ctx.strokeStyle = '#d6ccb8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(v.caixa.x + 1, 6);
        ctx.lineTo(v.caixa.x + 1, v.caixa.h - 6);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else {
      ctx.restore();
      const tam = Math.max(15, Math.min(26, 0.0062 * v.escala));
      // à esquerda do fio, sem encostar nele
      const ySelo = -0.036;
      const xFio = a.px + ((pos.x - a.px) * (ySelo + COMPRIMENTO_FIO)) / (pos.y + COMPRIMENTO_FIO);
      const xs = Math.min(paraTela(v, a.px - 0.02, 0).x, paraTela(v, xFio, 0).x - 12);
      const ys = paraTela(v, 0, ySelo).y;
      const caixaSelo = desenharSelo(ctx, xs, ys, tipo, tam, 'right');
      if (ampliado) {
        desenharTexto(ctx, estado.ampliar ? `efeito ampliado ${FATOR_AMPLIACAO}×` : 'efeito em tamanho real', caixaSelo.x + caixaSelo.w / 2, caixaSelo.y - 10, {
          tamanho: 11,
          cor: '#6b6b6b',
        });
      }
      if (passouCurie(a)) {
        desenharAviso(ctx, mensagemPassouCurie(MATERIAIS[a.material].nomeNaFrase), largura / 2, 8, Math.min(largura - 16, 520), {
          tamanho: largura < 500 ? 12 : 14,
        });
      }
    }
  }

  function desenharVistaSuper(v, agora) {
    const lev = estado.levitacao;
    if (estado.linhas) {
      const linhas = linhasDaVista(v, agora, 0);
      desenharLinhas(ctx, linhas.map((l) => l.map((p) => paraTela(v, p.x, p.y))));
    }
    desenharImaDisco(ctx, v);
    const c = paraTela(v, 0, -lev.h);
    const r = ESFERA_SUPER.raio * v.escala;
    desenharEsfera(ctx, c, r, lev.amostra);
    desenharTexto(ctx, nomeDaAmostra(lev.amostra), c.x + r + 8, c.y, { alinhar: 'left', tamanho: 12 });
    const F = forcaLevitacao(lev.amostra, lev.h);
    desenharForca(ctx, c, { x: 0, y: -F }, 'F');
    if (lev.amostra.temperaturaSuper !== TEMPERATURA_SUPER.padrao) {
      const fx = faixaDeTemperatura(lev.amostra);
      const xT = c.x - r - 40;
      desenharTermometro(ctx, xT, c.y - 40, c.y + 30, (fx.valor - fx.min) / (fx.max - fx.min), `${Math.round(fx.valor)} K`);
    }
    if (estado.dentro) {
      const R = Math.max(28, Math.min(50, v.caixa.w * 0.12));
      const lupa = posicaoLupa(c, r, R, v.caixa);
      desenharLupa(ctx, lupa, R, lev.amostra, c, infoLupa(lev.amostra, campoDoDisco(0, -lev.h)));
    }
  }

  function desenharVistaGrafite(v) {
    const p = estado.placa;
    desenharGradeNeodimio(ctx, v);
    const caixa = desenharPlaca(ctx, v, p.material, p.z, EXAGERO_PLACA, arrasto?.tipo === 'placa');
    desenharTexto(ctx, `Placa de ${MATERIAIS[p.material].nome.toLowerCase()}`, caixa.x + caixa.w / 2, caixa.y - 12, { tamanho: 12 });
    // cota da altura
    const xCota = caixa.x + caixa.w + 14;
    const y0 = paraTela(v, 0, 0).y;
    const y1 = caixa.y + caixa.h;
    ctx.save();
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xCota, y0);
    ctx.lineTo(xCota, y1);
    ctx.moveTo(xCota - 4, y0);
    ctx.lineTo(xCota + 4, y0);
    ctx.moveTo(xCota - 4, y1);
    ctx.lineTo(xCota + 4, y1);
    ctx.stroke();
    ctx.restore();
    desenharTexto(ctx, `${f2.format(p.z * 1000)} mm`, xCota + 6, (y0 + y1) / 2 - 8, { alinhar: 'left', tamanho: 12 });
    desenharTexto(ctx, `(altura ampliada ${EXAGERO_PLACA}× no desenho)`, xCota + 6, (y0 + y1) / 2 + 8, { alinhar: 'left', tamanho: 10, cor: '#6b6b6b' });
  }

  /** Leitura do gaussímetro na ponta da sonda. */
  function leituraGaussimetro(v, ponta) {
    if (v.tipo === 'super') {
      if (dentroDoDisco(ponta.x, ponta.y)) return ['Gaussímetro', 'dentro do ímã'];
      const b = campoDaLevitacao()(ponta.x, ponta.y);
      const onde = Math.hypot(ponta.x, ponta.y + estado.levitacao.h) < ESFERA_SUPER.raio ? 'dentro do supercondutor' : 'no ar';
      return [`|B| = ${formatarCampoT(Math.hypot(b.bx, b.by))}`, onde];
    }
    if (fonte().dentro(ponta.x, ponta.y)) return ['Gaussímetro', 'dentro do ímã'];
    const a = v.amostra;
    const b = campoDaBancada(a)(ponta.x, ponta.y);
    const p = posicaoAmostra(a);
    const onde = Math.hypot(ponta.x - p.x, ponta.y - p.y) < RAIO_AMOSTRA ? `dentro: ${nomeDaAmostra(a)}` : 'no ar';
    return [`|B| = ${formatarCampoT(Math.hypot(b.bx, b.by))}`, onde];
  }

  const comGaussimetro = () => estado.gaussimetro && (estado.modo === 'pendulo' || estado.modo === 'super');

  function redesenhar(agora) {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, largura, altura);
    vistas = calcularVistas();
    vistas.forEach((v, i) => {
      if (v.tipo === 'bancada' || v.tipo === 'estacao') desenharBancada(v, agora, v.indice ?? i);
      else if (v.tipo === 'super') desenharVistaSuper(v, agora);
      else desenharVistaGrafite(v);
    });
    if (comGaussimetro()) {
      const v = vistas[0];
      const s = sondaNoMundo();
      desenharGaussimetro(ctx, paraTela(v, s.x, s.y), leituraGaussimetro(v, s), arrasto?.tipo === 'sonda');
    }
  }

  // ---- Painel ----
  function atualizarPainel() {
    const modo = estado.modo;
    const a = estado.amostra;
    const comp = modo === 'comparar';
    const pend = modo === 'pendulo';
    raiz.querySelector('.cena-mt').classList.toggle('comparando', comp);
    for (const b of raiz.querySelectorAll('[data-estacao]')) b.setAttribute('aria-selected', String(Number(b.dataset.estacao) === estacao));
    const tempAmostra = modo === 'super' ? estado.levitacao.amostra : pend && (ehFerromagnetico(a.material) || a.material === 'supercondutor') ? a : null;
    const visivel = {
      fonte: pend || comp,
      distancia: pend || comp,
      corrente: (pend || comp) && estado.fonte === 'eletroima',
      temperatura: !!tempAmostra,
      'tipo-ferro': pend && a.material === 'ferro',
      desmagnetizar: pend && a.material === 'ferro' && a.tipoFerro === 'aco',
      placa: modo === 'grafite',
      'tamanho-real': (pend && ehAmpliado(a)) || comp,
      linhas: pend || comp || modo === 'super',
      gaussimetro: pend || modo === 'super',
      dentro: pend || comp || modo === 'super',
    };
    for (const el of raiz.querySelectorAll('[data-mostrar]')) el.hidden = !visivel[el.dataset.mostrar];
    const marcar = (acao, ligado) => $(`[data-acao="${acao}"]`).setAttribute('aria-pressed', String(ligado));
    marcar('linhas', estado.linhas);
    marcar('gaussimetro', estado.gaussimetro);
    marcar('tamanho-real', !estado.ampliar);
    marcar('dentro', estado.dentro);
    marcar('ferro-doce', a.tipoFerro === 'doce');
    marcar('aco', a.tipoFerro === 'aco');
    marcar('ligar', estado.ligado);
    $('[data-acao="ligar"]').textContent = estado.ligado ? 'Desligar' : 'Ligar';
    $('[data-acao="material"]').value = pend ? a.material : `modo:${modo}`;
    $('[data-acao="fonte"]').value = estado.fonte;
    $('[data-acao="distancia"]').value = String(estado.distancia);
    saida('distancia').textContent = `${f1.format(estado.distancia * 100)} cm`;
    $('[data-acao="corrente"]').value = String(estado.corrente);
    saida('corrente').textContent = `${f1.format(estado.corrente)} A`;
    $('[data-acao="material-placa"]').value = estado.placa.material;
    if (tempAmostra) {
      const fx = faixaDeTemperatura(tempAmostra);
      const controle = $('[data-acao="temperatura"]');
      controle.min = String(fx.min);
      controle.max = String(fx.max);
      controle.step = '1';
      controle.value = String(fx.valor);
      controle.setAttribute('aria-label', `Temperatura da amostra (${fx.unidade})`);
      saida('temperatura').textContent = `${Math.round(fx.valor)} ${fx.unidade}`;
      const super_ = fx.unidade === 'K';
      $('[data-acao="macarico"]').textContent = super_ ? '🔥 Aquecer (120 K)' : '🔥 Maçarico';
      $('[data-acao="nitrogenio"]').textContent = super_ ? '❄ Nitrogênio líquido (77 K)' : '❄ Nitrogênio líquido';
    }

    // aviso do efeito ampliado
    const aviso = saida('aviso');
    const ampliados = amostrasAtivas().some(ehAmpliado);
    aviso.hidden = !ampliados;
    aviso.textContent = estado.ampliar ? AVISO_AMPLIADO : AVISO_TAMANHO_REAL;
    aviso.classList.toggle('real', !estado.ampliar);
    atualizarExplicacao();
    atualizarLeituras();
  }

  /** Nota que depende do estado da amostra (Curie, aço magnetizado...). */
  function notaDaAmostra(a) {
    const { classe } = comportamento(a);
    const mat = MATERIAIS[a.material];
    if (passouCurie(a)) {
      return `Acima de ${mat.tc} °C (temperatura de Curie), ${mat.nomeNaFrase} se comporta como paramagnético. A susceptibilidade segue a lei de Curie–Weiss, χ = C/(T − Tc), e fica pequena longe de Tc: agora χ ≈ ${new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 2 }).format(classe === 'para' ? comportamento(a).chi : 0)}. Este efeito não é ampliado.`;
    }
    if (a.material === 'neodimio' && !a.imantado) {
      return 'Este ímã de neodímio passou da temperatura de Curie e perdeu a magnetização. Resfriado longe de outros ímãs, ele não volta a ser ímã: os domínios ficam desalinhados. Ainda é atraído pelo ímã, como o ferro, mas para magnetizá-lo de novo seria preciso um campo de uns 3 T.';
    }
    if (a.material === 'gadolinio' && classe === 'ferro') return `O gadolínio só é ferromagnético abaixo de uns ${mat.tc} °C: num dia quente, ele já é paramagnético.`;
    if (a.material === 'ferro' && a.tipoFerro === 'aco' && Math.hypot(a.rem.x, a.rem.y) > 1e4) return 'Este aço ficou magnetizado: virou um ímã fraco, mesmo longe do ímã.';
    if (a.material === 'supercondutor' && classe === 'normal') {
      return `Acima de ${MATERIAIS.supercondutor.tc} K (temperatura crítica), este material não é supercondutor e quase não reage ao ímã.`;
    }
    return '';
  }

  const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function atualizarExplicacao() {
    const modo = estado.modo;
    const partes = ['<h2 id="titulo-info">O que está acontecendo?</h2>'];
    const descricao = (chave) => `<h3>${DESCRICOES[chave].titulo}</h3><p>${DESCRICOES[chave].texto}</p>`;
    if (modo === 'comparar') {
      partes.push('<p>As quatro amostras estão à mesma distância de ímãs iguais. Cada uma reage de um jeito:</p>');
      for (const k of ['ferro', 'para', 'dia', 'super']) partes.push(descricao(k));
    } else if (modo === 'super') {
      partes.push(descricao('super'));
      const nota = notaDaAmostra(estado.levitacao.amostra);
      if (nota) partes.push(`<p class="mt-nota">${escapar(nota)}</p>`);
    } else if (modo === 'grafite') {
      partes.push(descricao(chaveDescricao(estado.placa.material)));
    } else {
      const a = estado.amostra;
      partes.push(descricao(chaveDescricao(a.material)));
      const nota = notaDaAmostra(a);
      if (nota) partes.push(`<p class="mt-nota">${escapar(nota)}</p>`);
      if (a.material === 'ferro') partes.push(`<h3>O teste do clipe</h3><p>${NOTA_CLIPE}</p>`);
    }
    if (modo === 'pendulo' || modo === 'comparar') {
      partes.push(`<h3>Efeito ampliado</h3><p>${AVISO_AMPLIADO} Nos materiais paramagnéticos e diamagnéticos, a força é multiplicada por ${FATOR_AMPLIACAO}; marque “Tamanho real” para ver o efeito verdadeiro.</p>`);
    }
    partes.push(`<h3>Ímãs de neodímio</h3><p>${NOTA_NEODIMIO}</p>`);
    partes.push(`<h3>Pergunta para pensar</h3><p>${PERGUNTA}</p><details class="resposta"><summary>Ver resposta</summary><p>${RESPOSTA}</p></details>`);
    partes.push(`<p class="mt-nota">${NOTA_MODELO}</p>`);
    const html = partes.join('');
    if (html !== textoInfo) {
      textoInfo = html;
      $('.texto-info').innerHTML = html;
    }
  }

  /** Textos que mudam com a animação (força, ângulo, alturas). */
  function atualizarLeituras() {
    const est = saida('leitura');
    if (estado.modo === 'grafite') {
      const m = estado.placa.material;
      const h = alturaPlaca(m);
      const nome = MATERIAIS[m].nome.toLowerCase();
      if (h !== null) {
        est.textContent = `A placa de ${nome} levita a ${f2.format(h * 1000)} mm da grade: a repulsão diamagnética vence o peso. Aqui o efeito é real, sem ampliação.`;
      } else if (MATERIAIS[m].chi > 0) {
        est.textContent = `O ${nome} é paramagnético: é atraído (muito fracamente) e fica apoiado nos ímãs.`;
      } else {
        est.textContent = `A placa de ${nome} não levita: ela é repelida, mas a força é fraca demais para vencer o peso.`;
      }
      return;
    }
    if (estado.modo === 'super') {
      const lev = estado.levitacao;
      const gap = (lev.h - ESFERA_SUPER.raio) * 1000;
      est.textContent =
        comportamento(lev.amostra).classe === 'super'
          ? `Abaixo da temperatura crítica (${MATERIAIS.supercondutor.tc} K): o supercondutor expulsa o campo (efeito Meissner) e flutua a ${f1.format(gap)} mm acima do ímã.`
          : `Acima da temperatura crítica (${MATERIAIS.supercondutor.tc} K): o material deixa de ser supercondutor, o campo entra nele e ele cai sobre o ímã.`;
      return;
    }
    const nomesSelo = { atraida: 'atraída', repelida: 'repelida', nada: 'quase nada' };
    const a = amostraFocada();
    if (!a) {
      est.textContent = `Mesmo ímã, mesma distância: ${estado.comparacao.map((x) => `${MATERIAIS[x.material].nome}, ${nomesSelo[resultado(x)]}`).join('; ')}.`;
      return;
    }
    const { campo } = fonte();
    const F = forcas.get(a.id) ?? { x: 0, y: 0 };
    const f = Math.hypot(F.x, F.y);
    const p = posicaoAmostra(a);
    const b = campo(p.x, p.y);
    const partes = [
      `${nomeDaAmostra(a)}: ${nomesSelo[resultado(a)]}.`,
      `Força magnética: ${formatarNewtons(f)}${estado.ampliar && ehAmpliado(a) ? ` (ampliada ${FATOR_AMPLIACAO}×)` : ''}.`,
      `Desvio do fio: ${f1.format(Math.abs((a.theta * 180) / Math.PI))}°.`,
      `Campo do ímã na amostra: ${formatarCampoT(Math.hypot(b.bx, b.by))}.`,
    ];
    if (passouCurie(a)) {
      // pêndulo de Curie: a força abaixo de Tc e a de agora, no mesmo lugar
      const fria = forcaAbaixoDeTc(a, campo, p.x, p.y);
      const ff = Math.hypot(fria.x, fria.y);
      partes.push(`No mesmo lugar, abaixo de Tc (a ${Math.round(temperaturaDeReferencia(a.material))} °C): ${formatarNewtons(ff)}.`);
      if (f > 0) partes.push(mensagemCurie(a.material, ff / f));
    }
    if (a.material === 'ferro') partes.push(a.clipePreso ? 'O clipe grudou na amostra.' : 'O clipe não grudou.');
    est.textContent = partes.join(' ');
  }

  // ---- Janela "O que está acontecendo?" ----
  let focoAntesDaInfo = null;
  function abrirInfo() {
    if (janelaInfo.open) return;
    atualizarExplicacao();
    focoAntesDaInfo = document.activeElement;
    if (janelaInfo.showModal) janelaInfo.showModal();
    else janelaInfo.setAttribute('open', '');
  }
  function fecharInfo() {
    if (!janelaInfo.open) return;
    if (janelaInfo.close) janelaInfo.close();
    else {
      janelaInfo.removeAttribute('open');
      aoFecharInfo();
    }
  }
  function aoFecharInfo() {
    focoAntesDaInfo?.focus?.({ preventScroll: true });
    focoAntesDaInfo = null;
  }

  // ---- Animação ----
  function quadro(agora) {
    if (desmontado) return;
    const dt = Math.min(0.05, Math.max(0, (agora - ultimoQuadro) / 1000));
    ultimoQuadro = agora;
    if (!document.hidden) {
      avancar(dt);
      redesenhar(agora);
      if (agora - ultimaLeitura > 250) {
        ultimaLeitura = agora;
        atualizarLeituras();
        if (janelaInfo.open) atualizarExplicacao();
      }
    }
    requestAnimationFrame(quadro);
  }

  // ---- Toque e mouse ----
  function ponteiro(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  /** Retângulo (mundo) do ímã e do apoio dele, para arrastar. */
  function caixaDoIma() {
    if (estado.fonte === 'neodimio') return { x0: -IMA_NEODIMIO.comprimento - 0.002, x1: 0, y0: -IMA_NEODIMIO.altura / 2, y1: BANCADA.mesa };
    return { x0: -ELETROIMA.comprimento, x1: 0, y0: -ELETROIMA.bobina.altura / 2, y1: BANCADA.mesa };
  }

  function alvoEm(p) {
    const folga = 12;
    if (comGaussimetro()) {
      const v = vistas[0];
      const sm = sondaNoMundo();
      const s = paraTela(v, sm.x, sm.y);
      // ponta e haste (para cima e para a direita)
      for (let t = 0; t <= 68; t += 6) {
        if (Math.hypot(p.x - (s.x + t * Math.SQRT1_2), p.y - (s.y - t * Math.SQRT1_2)) < folga) return { tipo: 'sonda', v };
      }
    }
    for (const v of vistas) {
      if (v.tipo === 'bancada' || v.tipo === 'estacao') {
        const c = caixaDoIma();
        const a = paraTela(v, c.x0, c.y0);
        const b = paraTela(v, c.x1, c.y1);
        if (p.x > a.x - 6 && p.x < b.x + 6 && p.y > a.y - 6 && p.y < b.y) return { tipo: 'ima', v };
      } else if (v.tipo === 'super') {
        const c = paraTela(v, 0, -estado.levitacao.h);
        if (Math.hypot(p.x - c.x, p.y - c.y) < ESFERA_SUPER.raio * v.escala + folga) return { tipo: 'levitacao', v };
      } else if (v.tipo === 'grafite') {
        const yb = paraTela(v, 0, 0).y - estado.placa.z * EXAGERO_PLACA * v.escala;
        const a = paraTela(v, -0.015, 0);
        if (p.x > a.x - folga && p.x < a.x + 0.03 * v.escala + folga && p.y > yb - 30 && p.y < yb + folga) return { tipo: 'placa', v };
      }
    }
    return null;
  }

  function aoPressionar(ev) {
    const p = ponteiro(ev);
    const alvo = alvoEm(p);
    if (!alvo) return;
    ev.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(ev.pointerId);
    arrasto = { ...alvo, id: ev.pointerId, inicio: p };
    if (alvo.tipo === 'ima') {
      arrasto.distancia = estado.distancia;
      arrasto.escala = alvo.v.escala;
    } else if (alvo.tipo === 'sonda') {
      const m = paraMundo(alvo.v, p.x, p.y);
      const s = sondaNoMundo();
      arrasto.dx = s.x - m.x;
      arrasto.dy = s.y - m.y;
    }
    canvas.classList.add('arrastando');
  }

  function aoMover(ev) {
    if (!arrasto) {
      if (ev.pointerType === 'mouse') canvas.style.cursor = alvoEm(ponteiro(ev)) ? 'grab' : '';
      return;
    }
    if (ev.pointerId !== arrasto.id) return;
    const p = ponteiro(ev);
    const v = arrasto.v;
    if (arrasto.tipo === 'ima') {
      // arrastar o ímã para a direita aproxima-o do fio
      mudarDistancia(arrasto.distancia - (p.x - arrasto.inicio.x) / arrasto.escala);
      atualizarPainel();
      return;
    }
    const vAgora = vistas[0] ?? v;
    const m = paraMundo(vAgora, p.x, p.y);
    if (arrasto.tipo === 'sonda') {
      const w = vAgora.mundo;
      const x = Math.max(w.x0, Math.min(w.x1, m.x + arrasto.dx));
      const y = Math.max(w.y0, Math.min(w.y1, m.y + arrasto.dy));
      if (estado.modo === 'super') estado.sonda.super = { x, y };
      else estado.sonda.pendulo = { x: x - (estado.distancia - PX_REF), y };
    } else if (arrasto.tipo === 'levitacao') {
      estado.levitacao.h = Math.max(ESFERA_SUPER.raio, Math.min(0.085, -m.y));
      estado.levitacao.v = 0;
    } else if (arrasto.tipo === 'placa') {
      const y0 = paraTela(vAgora, 0, 0).y;
      estado.placa.z = Math.max(0, Math.min(0.0045, (y0 - p.y) / (EXAGERO_PLACA * vAgora.escala)));
      estado.placa.v = 0;
    }
  }

  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    arrasto = null;
    canvas.classList.remove('arrastando');
  }

  function aoTeclar(ev) {
    if (!pendurada()) return;
    const passo = ev.shiftKey ? 0.01 : 0.002;
    if (ev.key === 'ArrowLeft') mudarDistancia(estado.distancia + passo);
    else if (ev.key === 'ArrowRight') mudarDistancia(estado.distancia - passo);
    else return;
    ev.preventDefault();
    atualizarPainel();
  }

  // ---- Botões e controles ----
  /** Celular: mostra a bancada de outro material. */
  function mudarEstacao(i) {
    estacao = (i + COMPARAR.length) % COMPARAR.length;
    arrasto = null;
    atualizarPainel();
  }

  /** Amostra cuja temperatura o controle muda. */
  const amostraDaTemperatura = () => (estado.modo === 'super' ? estado.levitacao.amostra : estado.amostra);

  function mudarTemperatura(a, valor) {
    const fx = faixaDeTemperatura(a);
    const t = Math.max(fx.min, Math.min(fx.max, valor));
    if (ehFerromagnetico(a.material)) a.temperaturaFerro = t;
    else a.temperaturaSuper = t;
  }

  function aoClicar(ev) {
    const est = ev.target.closest('[data-estacao]');
    if (est) {
      mudarEstacao(Number(est.dataset.estacao));
      return;
    }
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) return;
    const acao = botao.dataset.acao;
    const a = estado.amostra;
    if (acao === 'estacao-anterior' || acao === 'estacao-seguinte') {
      mudarEstacao(estacao + (acao === 'estacao-seguinte' ? 1 : -1));
      return;
    }
    if (acao === 'info') {
      abrirInfo();
      return;
    }
    if (acao === 'fechar-info') {
      fecharInfo();
      return;
    }
    if (acao === 'linhas') estado.linhas = !estado.linhas;
    else if (acao === 'gaussimetro') estado.gaussimetro = !estado.gaussimetro;
    else if (acao === 'tamanho-real') estado.ampliar = !estado.ampliar;
    else if (acao === 'dentro') estado.dentro = !estado.dentro;
    else if (acao === 'ligar') {
      estado.ligado = !estado.ligado;
      atualizarEletroima();
    } else if (acao === 'macarico') mudarTemperatura(amostraDaTemperatura(), faixaDeTemperatura(amostraDaTemperatura()).quente);
    else if (acao === 'nitrogenio') mudarTemperatura(amostraDaTemperatura(), faixaDeTemperatura(amostraDaTemperatura()).frio);
    else if (acao === 'soltar-placa') {
      estado.placa.z = 0.004;
      estado.placa.v = 0;
    } else if (acao === 'ferro-doce' || acao === 'aco') {
      const tipo = acao === 'aco' ? 'aco' : 'doce';
      if (a.tipoFerro !== tipo) {
        a.tipoFerro = tipo;
        a.rem = { x: 0, y: 0 };
        a.clipePreso = false;
      }
    } else if (acao === 'desmagnetizar') {
      a.rem = { x: 0, y: 0 };
      a.clipePreso = false;
    } else return;
    atualizarPainel();
  }

  function aoMudar(ev) {
    const el = ev.target;
    const acao = el.dataset?.acao;
    if (acao === 'material') {
      if (el.value.startsWith('modo:')) {
        estado.modo = el.value.slice(5);
      } else {
        estado.modo = 'pendulo';
        if (estado.amostra.material !== el.value) {
          trocarMaterial(estado.amostra, el.value);
          estado.amostra.clipePreso = false;
          estado.amostra.temperaturaSuper = TEMPERATURA_SUPER.padrao;
        }
      }
      arrasto = null;
      cacheLinhas.clear();
    } else if (acao === 'fonte') {
      estado.fonte = el.value;
      for (const x of [estado.amostra, ...estado.comparacao]) {
        x.contato = false;
        desencostar(x);
      }
    } else if (acao === 'distancia') mudarDistancia(Number(el.value));
    else if (acao === 'corrente') {
      estado.corrente = Number(el.value);
      atualizarEletroima();
    } else if (acao === 'temperatura') mudarTemperatura(amostraDaTemperatura(), Number(el.value));
    else if (acao === 'material-placa') {
      estado.placa.material = el.value;
      estado.placa.z = 0.004; // a placa nova é solta de cima
      estado.placa.v = 0;
    } else return;
    atualizarPainel();
  }

  raiz.addEventListener('click', aoClicar);
  raiz.addEventListener('input', aoMudar);
  raiz.addEventListener('change', aoMudar);
  canvas.addEventListener('pointerdown', aoPressionar);
  canvas.addEventListener('pointermove', aoMover);
  canvas.addEventListener('pointerup', aoSoltar);
  canvas.addEventListener('pointercancel', aoSoltar);
  canvas.addEventListener('keydown', aoTeclar);
  janelaInfo.addEventListener('close', aoFecharInfo);

  const desligarAlca = ligarAlcaPainel($('.rm-corpo'));
  const observador = new ResizeObserver(() => redimensionar());
  observador.observe(canvas.parentElement);
  redimensionar();
  atualizarPainel();
  requestAnimationFrame(quadro);

  return () => {
    desmontado = true;
    desligarAlca();
    observador.disconnect();
    raiz.removeEventListener('click', aoClicar);
    raiz.removeEventListener('input', aoMudar);
    raiz.removeEventListener('change', aoMudar);
  };
}
