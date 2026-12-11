/**
 * Cena "Materiais no campo magnético" (módulo Campo Magnético).
 *
 * Quatro abas:
 *  - Pêndulos: um eletroímã e até 4 amostras penduradas, que podem ser
 *    arrastadas para perto ou longe dele;
 *  - Comparar todos: ferro, alumínio, bismuto e supercondutor, cada um
 *    diante de um eletroímã igual, à mesma distância;
 *  - Grafite levitando: placa fina sobre uma grade de ímãs de neodímio;
 *  - Supercondutor: esfera sobre um ímã, com controle de temperatura
 *    (efeito Meissner).
 */
import {
  APOIO_MINIMO,
  ELETROIMA,
  ESFERA_SUPER,
  FATOR_AMPLIACAO,
  IMA_DISCO,
  MATERIAIS,
  MATERIAIS_PLACA,
  MAX_AMOSTRAS,
  ORDEM_MATERIAIS,
  RAIO_AMOSTRA,
  TEMPERATURA_FERRO,
  TEMPERATURA_SUPER,
  alturaDeEquilibrio,
  alturaPlaca,
  campoComAmostras,
  campoDoDisco,
  campoDoEletroima,
  comportamento,
  criarAmostra,
  dentroDoDisco,
  dentroDoEletroima,
  ehAmpliado,
  ehFerromagnetico,
  forcaAbaixoDeTc,
  mensagemCurie,
  temperaturaDeReferencia,
  trocarMaterial,
  esferaDaAmostra,
  forcaLevitacao,
  forcaMagnetica,
  fracaoAlinhada,
  magnetizacao,
  passoLevitacao,
  passoPendulo,
  passoPlaca,
  posicaoAmostra,
} from './fisica.js';
import { AVISO_AMPLIADO, AVISO_TAMANHO_REAL, DESCRICOES, NOTA_MODELO, PERGUNTA, RESPOSTA } from './textos.js';
import {
  desenharEletroima,
  desenharEsfera,
  desenharForca,
  desenharGaussimetro,
  desenharGradeNeodimio,
  desenharImaDisco,
  desenharLupa,
  desenharPendulo,
  desenharPlaca,
  desenharTexto,
  desenharTrilho,
  nomeDaAmostra,
  paraTela,
  posicaoLupa,
} from './desenho.js';
import { distribuirSementes, tracarLinha } from '../campo-magnetico/linhas.js';
import { CORES, desenharLinhas } from '../campo-magnetico/desenho.js';
import { ehCelular, htmlAlcaPainel, ligarAlcaPainel } from '../../tela.js';

const ABAS = [
  ['pendulos', 'Pêndulos'],
  ['comparar', 'Comparar todos'],
  ['grafite', 'Grafite levitando'],
  ['super', 'Supercondutor'],
];
/** Os quatro tipos de "Comparar todos" e a distância (m) do apoio à face do ímã. */
const COMPARAR = ['ferro', 'aluminio', 'bismuto', 'supercondutor'];
/** Nomes nas abas do celular (um quadro de material por vez). */
const NOMES_ESTACAO = ['Ferro', 'Alumínio', 'Bismuto', 'Super&shy;condutor'];
/** Altura (px) da faixa das abas dos materiais, no celular. */
const FAIXA_ESTACOES = 52;
const DISTANCIA_COMPARAR = 0.05;
/** Regiões do mundo (m) mostradas em cada vista. */
const MUNDO = {
  pendulos: { x0: -0.085, x1: 0.175, y0: -0.13, y1: 0.045 },
  estacao: { x0: -0.08, x1: 0.092, y0: -0.13, y1: 0.045 },
  super: { x0: -0.075, x1: 0.075, y0: -0.095, y1: 0.03 },
  grafite: { x0: -0.036, x1: 0.036, y0: -0.018, y1: 0.012 },
};
const APOIO_MAXIMO = { pendulos: 0.165, comparar: 0.084 };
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

/** Chave do texto "O que está acontecendo?" de um material. */
const chaveDescricao = (material) => {
  const c = MATERIAIS[material].classe;
  return c === 'ferro' ? 'ferro' : c === 'super' ? 'super' : c;
};

const opcoesMateriais = (lista) =>
  lista.map((m) => `<option value="${m}">${MATERIAIS[m].nome}</option>`).join('');

export function montarMateriais(raiz) {
  raiz.innerHTML = `
    <section class="simulacao cena-mt" aria-labelledby="titulo-mt">
      <header class="barra-topo">
        <a class="voltar" href="#/campo-magnetico">← Campo Magnético</a>
        <h1 id="titulo-mt">Materiais no campo magnético</h1>
      </header>
      <div class="rm-corpo">
        <div class="rm-area">
          <canvas tabindex="0" aria-label="Eletroímã e amostras de materiais penduradas por fios, com a seta da força magnética sobre cada uma. Arraste as amostras para perto ou longe do ímã."></canvas>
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
          <div class="rm-modos mt-abas" role="tablist" aria-label="Cena">
            ${ABAS.map(([id, nome]) => `<button type="button" role="tab" class="aba" data-aba="${id}" aria-selected="false">${nome}</button>`).join('')}
          </div>
          <div class="rm-controles">
            <label class="controle-deslizante" data-para="pendulos comparar">
              <span>Corrente</span>
              <input type="range" min="${ELETROIMA.corrente.min}" max="${ELETROIMA.corrente.max}" step="${ELETROIMA.corrente.passo}" value="${ELETROIMA.corrente.padrao}" data-acao="corrente" aria-label="Corrente no eletroímã (A)">
              <output data-saida="corrente"></output>
            </label>
            <div class="mt-linha" data-para="pendulos">
              <select data-acao="novo-material" aria-label="Material da nova amostra">${opcoesMateriais(ORDEM_MATERIAIS)}</select>
              <button type="button" class="botao pequeno" data-acao="adicionar">+ Adicionar amostra</button>
            </div>
            <button type="button" class="botao pequeno secundario" data-para="comparar" data-acao="recolocar">↺ Recolocar à mesma distância</button>
            <button type="button" class="opcao-menu" data-para="pendulos comparar super" data-acao="linhas" aria-pressed="true"><span class="caixinha" aria-hidden="true"></span>Linhas de campo</button>
            <button type="button" class="opcao-menu" data-para="pendulos super" data-acao="gaussimetro" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Gaussímetro</button>
            <button type="button" class="opcao-menu" data-para="comparar" data-acao="dentro-todas" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Ver por dentro (todas)</button>
            <button type="button" class="opcao-menu" data-para="pendulos comparar" data-acao="tamanho-real" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Ver o efeito em tamanho real</button>
            <label class="mt-campo" data-para="grafite">
              <span>Placa de</span>
              <select data-acao="material-placa">${opcoesMateriais(MATERIAIS_PLACA)}</select>
            </label>
            <button type="button" class="botao pequeno secundario" data-para="grafite" data-acao="soltar-placa">↓ Soltar a placa de cima</button>
            <label class="controle-deslizante" data-para="super">
              <span>Temperatura</span>
              <input type="range" min="${TEMPERATURA_SUPER.min}" max="${TEMPERATURA_SUPER.max}" step="${TEMPERATURA_SUPER.passo}" value="${TEMPERATURA_SUPER.padrao}" data-acao="temp-levitacao" aria-label="Temperatura do supercondutor (K)">
              <output data-saida="temp-levitacao"></output>
            </label>
            <div class="mt-linha" data-para="super">
              <button type="button" class="botao pequeno secundario" data-acao="resfriar">❄ Nitrogênio líquido (77 K)</button>
              <button type="button" class="botao pequeno secundario" data-acao="aquecer">Aquecer (120 K)</button>
            </div>
            <button type="button" class="opcao-menu" data-para="super" data-acao="dentro-levitacao" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>Ver por dentro</button>
          </div>
          <p class="mt-aviso" data-saida="aviso" hidden></p>
          <p class="mt-estado" data-saida="estado" aria-live="polite" hidden></p>
          <div class="mt-amostra" data-saida="amostra" hidden>
            <h2 data-saida="nome-amostra"></h2>
            <label class="mt-campo" data-campo="material">
              <span>Material</span>
              <select data-acao="material">${opcoesMateriais(ORDEM_MATERIAIS)}</select>
            </label>
            <div class="mt-linha" data-campo="tipo-ferro" role="group" aria-label="Tipo de ferro">
              <button type="button" class="botao pequeno secundario" data-acao="ferro-doce" aria-pressed="true">Ferro doce</button>
              <button type="button" class="botao pequeno secundario" data-acao="aco" aria-pressed="false">Aço</button>
            </div>
            <label class="controle-deslizante" data-campo="temp-ferro">
              <span>Temperatura</span>
              <input type="range" min="${TEMPERATURA_FERRO.min}" max="${TEMPERATURA_FERRO.max}" step="${TEMPERATURA_FERRO.passo}" value="${TEMPERATURA_FERRO.padrao}" data-acao="temp-ferro" aria-label="Temperatura da amostra (°C)">
              <output data-saida="temp-ferro"></output>
            </label>
            <label class="controle-deslizante" data-campo="temp-super">
              <span>Temperatura</span>
              <input type="range" min="${TEMPERATURA_SUPER.min}" max="${TEMPERATURA_SUPER.max}" step="${TEMPERATURA_SUPER.passo}" value="${TEMPERATURA_SUPER.padrao}" data-acao="temp-super" aria-label="Temperatura do supercondutor (K)">
              <output data-saida="temp-super"></output>
            </label>
            <div class="mt-linha">
              <button type="button" class="botao pequeno secundario" data-acao="ver-dentro" aria-pressed="false">🔍 Ver por dentro</button>
              <button type="button" class="botao pequeno secundario" data-acao="desmagnetizar" data-campo="desmagnetizar">Desmagnetizar</button>
              <button type="button" class="botao pequeno perigo" data-acao="remover" data-campo="remover">Remover</button>
            </div>
            <p class="mt-leitura" data-saida="leitura"></p>
          </div>
          <div class="mt-pergunta" data-para="comparar">
            <h2>Pergunta para pensar</h2>
            <p>${PERGUNTA}</p>
            <button type="button" class="botao pequeno" data-acao="resposta" aria-expanded="false">Ver resposta</button>
            <p class="mt-resposta" data-saida="resposta" hidden>${RESPOSTA}</p>
          </div>
          <details class="mt-explica" open>
            <summary>O que está acontecendo?</summary>
            <h3 data-saida="titulo-explica"></h3>
            <p data-saida="texto-explica"></p>
            <p class="mt-nota" data-saida="nota-explica" hidden></p>
          </details>
          <p class="rm-rodape-painel" aria-hidden="true">${NOTA_MODELO}</p>
        </aside>
      </div>
      <p class="rm-rodape">${NOTA_MODELO}</p>
    </section>
  `;

  const $ = (sel) => raiz.querySelector(sel);
  const saida = (nome) => $(`[data-saida="${nome}"]`);
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');

  // ---- Estado ----
  const criarComparacao = () =>
    COMPARAR.map((m) => {
      const a = criarAmostra(m, DISTANCIA_COMPARAR);
      return a;
    });
  const levitante = criarAmostra('supercondutor');
  const estado = {
    corrente: ELETROIMA.corrente.padrao,
    ampliar: true,
    linhas: true,
    gaussimetro: false,
    dentroTodas: false,
    amostras: [criarAmostra('ferro', 0.05)],
    comparacao: criarComparacao(),
    selecionada: { pendulos: null, comparar: null },
    resposta: false,
    sonda: { pendulos: { x: 0.03, y: 0.028 }, super: { x: 0.035, y: -0.03 } },
    placa: { material: 'grafite', z: alturaPlaca('grafite') ?? 0, v: 0 },
    levitacao: { amostra: levitante, h: alturaDeEquilibrio(levitante) ?? ESFERA_SUPER.raio, v: 0 },
  };
  estado.selecionada.pendulos = estado.amostras[0].id;
  estado.selecionada.comparar = estado.comparacao[0].id;
  let aba = 'pendulos';
  let estacao = 0; // no celular, "Comparar todos" mostra um material por vez
  let largura = 0;
  let altura = 0;
  let desmontado = false;
  let ultimoQuadro = performance.now();
  let ultimaLeitura = 0;
  let arrasto = null;
  let vistas = [];
  /** Linhas de campo por vista: { chave, linhas, quando }. */
  const cacheLinhas = new Map();
  /** Força atual sobre cada amostra (N), pelo id. */
  const forcas = new Map();

  let campoIma = campoDoEletroima(estado.corrente);
  const amostrasDaAba = () => (aba === 'pendulos' ? estado.amostras : aba === 'comparar' ? estado.comparacao : []);
  const selecionada = () => amostrasDaAba().find((a) => a.id === estado.selecionada[aba]) ?? null;

  // ---- Vistas (onde cada parte aparece no canvas) ----
  function ajustar(caixa, mundo, margem = 8) {
    const dx = mundo.x1 - mundo.x0;
    const dy = mundo.y1 - mundo.y0;
    const escala = Math.min((caixa.w - 2 * margem) / dx, (caixa.h - 2 * margem) / dy);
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

  function calcularVistas() {
    const tudo = { x: 0, y: 0, w: largura, h: altura };
    if (aba === 'pendulos') return [{ tipo: 'pendulos', ...ajustar(tudo, MUNDO.pendulos), amostras: estado.amostras }];
    if (aba === 'super') return [{ tipo: 'super', ...ajustar(tudo, MUNDO.super) }];
    if (aba === 'grafite') return [{ tipo: 'grafite', ...ajustar(tudo, MUNDO.grafite, 14) }];
    // celular: uma estação por vez, embaixo das abas dos materiais
    if (ehCelular()) {
      const caixa = { x: 0, y: FAIXA_ESTACOES, w: largura, h: Math.max(1, altura - FAIXA_ESTACOES) };
      const a = estado.comparacao[estacao];
      const c2 = { ...caixa, y: caixa.y + 18, h: caixa.h - 18 };
      return [{ tipo: 'estacao', ...ajustar(c2, MUNDO.estacao, 4), caixa, amostras: [a], indice: estacao }];
    }
    // comparar: 4 estações, em 2 × 2 ou numa fileira (tela muito larga)
    const fileira = largura / altura > 2.6;
    const col = fileira ? 4 : 2;
    const lin = fileira ? 1 : 2;
    const w = largura / col;
    const h = altura / lin;
    return estado.comparacao.map((a, i) => {
      const caixa = { x: (i % col) * w, y: Math.floor(i / col) * h, w, h };
      const c2 = { ...caixa, y: caixa.y + 18, h: caixa.h - 18 };
      return { tipo: 'estacao', ...ajustar(c2, MUNDO.estacao, 4), caixa, amostras: [a] };
    });
  }

  const paraMundo = (v, px, py) => ({ x: v.x0 + (px - v.ox) / v.escala, y: v.y0 + (py - v.oy) / v.escala });

  // ---- Física ----
  function avancar(dt) {
    let t = dt;
    while (t > 1e-9) {
      const h = Math.min(PASSO_FISICA, t);
      t -= h;
      if (aba === 'pendulos' || aba === 'comparar') {
        for (const a of amostrasDaAba()) {
          if (a.segurada) continue;
          forcas.set(a.id, passoPendulo(a, campoIma, h, { ampliar: estado.ampliar }));
        }
      } else if (aba === 'super') {
        if (!arrasto || arrasto.tipo !== 'levitacao') passoLevitacao(estado.levitacao.amostra, estado.levitacao, h);
      } else if (aba === 'grafite') {
        if (!arrasto || arrasto.tipo !== 'placa') passoPlaca(estado.placa.material, estado.placa, h);
      }
    }
    // amostras seguradas: força calculada sem mexer
    for (const a of amostrasDaAba()) {
      if (a.segurada) {
        const p = posicaoAmostra(a);
        forcas.set(a.id, forcaMagnetica(a, campoIma, p.x, p.y, { ampliar: estado.ampliar }));
      }
    }
  }

  // ---- Linhas de campo ----
  /** Pontos em volta do polo Norte do eletroímã, com a normal para fora. */
  function contornoPoloNorte() {
    const { altura: hh } = ELETROIMA;
    const d = 0.0015;
    const pts = [];
    const n = 14;
    for (let i = 0; i < n; i++) pts.push({ x: d, y: -hh / 2 + ((i + 0.5) * hh) / n, nx: 1, ny: 0, l: hh / n });
    for (let i = 0; i < 6; i++) {
      const x = -0.011 + ((i + 0.5) * 0.011) / 6;
      pts.push({ x, y: -hh / 2 - d, nx: 0, ny: -1, l: 0.011 / 6 }, { x, y: hh / 2 + d, nx: 0, ny: 1, l: 0.011 / 6 });
    }
    return pts;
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

  /** Sementes distribuídas conforme o fluxo para fora do contorno. */
  function sementes(campo, contorno, n) {
    const pesos = contorno.map((p) => {
      const b = campo(p.x, p.y);
      return Math.max(0, b.bx * p.nx + b.by * p.ny) * p.l;
    });
    return distribuirSementes(contorno, pesos, n);
  }

  function tracarDe(campo, lista, v, parar) {
    const m = v.mundo;
    const opcoes = {
      passo: 3 / v.escala,
      maxPassos: 1600,
      limites: { x0: m.x0 - 0.02, x1: m.x1 + 0.02, y0: m.y0 - 0.02, y1: m.y1 + 0.02 },
      parar,
    };
    return lista.map((s) => {
      const frente = tracarLinha(campo, s.x, s.y, 1, opcoes).pontos;
      const tras = tracarLinha(campo, s.x, s.y, -1, opcoes).pontos;
      return [...tras.reverse(), ...frente.slice(1)];
    });
  }

  function campoDaVista(v) {
    if (v.tipo === 'super') {
      const lev = estado.levitacao;
      const pos = { x: 0, y: -lev.h };
      return campoComAmostras(campoDoDisco, [esferaDaAmostra(lev.amostra, campoDoDisco, pos, ESFERA_SUPER.raio)]);
    }
    return campoComAmostras(
      campoIma,
      v.amostras.map((a) => esferaDaAmostra(a, campoIma, posicaoAmostra(a))),
    );
  }

  function chaveDaVista(v) {
    if (v.tipo === 'super') {
      const lev = estado.levitacao;
      return `s|${lev.h.toFixed(4)}|${comportamento(lev.amostra).classe}|${v.escala.toFixed(1)}`;
    }
    return `${v.tipo}|${estado.corrente}|${v.escala.toFixed(1)}|${v.amostras
      .map((a) => `${a.material}:${a.px.toFixed(4)}:${a.theta.toFixed(3)}:${comportamento(a).classe}:${a.tipoFerro}:${Math.round(Math.hypot(a.rem.x, a.rem.y) / 1e4)}`)
      .join(',')}`;
  }

  function calcularLinhas(v) {
    const campo = campoDaVista(v);
    if (v.tipo === 'super') {
      const lista = sementes(campo, contornoDisco(), 16);
      return tracarDe(campo, lista, v, dentroDoDisco);
    }
    const lista = [];
    if (estado.corrente > 0) {
      const n = Math.round(Math.min(26, 18 * Math.sqrt(estado.corrente / ELETROIMA.corrente.padrao)));
      lista.push(...sementes(campo, contornoPoloNorte(), v.tipo === 'estacao' ? Math.round(n * 0.7) : n));
    }
    // amostras de ferro magnetizadas (como o aço longe do ímã): linhas próprias
    for (const a of v.amostras) {
      if (comportamento(a).classe !== 'ferro') continue;
      const p = posicaoAmostra(a);
      const bi = campoIma(p.x, p.y);
      const M = magnetizacao(a, bi);
      const proprio = (2 / 3) * 4e-7 * Math.PI * Math.hypot(M.x, M.y);
      if (proprio < 0.005 || proprio < Math.hypot(bi.bx, bi.by)) continue;
      const r = RAIO_AMOSTRA + 0.001;
      const contorno = [];
      for (let i = 0; i < 36; i++) {
        const t = (2 * Math.PI * (i + 0.5)) / 36;
        contorno.push({ x: p.x + r * Math.cos(t), y: p.y + r * Math.sin(t), nx: Math.cos(t), ny: Math.sin(t), l: (2 * Math.PI * r) / 36 });
      }
      lista.push(...sementes(campo, contorno, 6));
    }
    return tracarDe(campo, lista, v, (x, y) => dentroDoEletroima(x, y));
  }

  function linhasDaVista(v, agora, i) {
    const chave = chaveDaVista(v);
    const id = `${aba}:${i}`;
    const c = cacheLinhas.get(id);
    if (c && c.chave === chave) return c.linhas;
    if (c && agora - c.quando < 140) return c.linhas; // não recalcula a cada quadro
    const linhas = calcularLinhas(v);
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
    const k = estado.ampliar || aba === 'super' ? 1 : 1 / FATOR_AMPLIACAO;
    return {
      b,
      fracao: fracaoAlinhada(a, b),
      angulo: Math.atan2(M.y, M.x),
      parcela: Math.min(0.6, 3 * B * k),
      amplitude: Math.min(1, (B / 0.15) * k),
      tempo: performance.now() / 1000,
    };
  }

  function desenharVistaPendulos(v, agora, i) {
    const sel = selecionada();
    if (v.tipo === 'estacao') {
      const c = v.caixa;
      ctx.save();
      ctx.strokeStyle = '#ddd6c7';
      ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1);
      ctx.restore();
      const a = v.amostras[0];
      desenharTexto(ctx, `${i + 1}. ${MATERIAIS[a.material].nome}`, c.x + 8, c.y + 12, { alinhar: 'left', tamanho: 13, peso: '700' });
    }
    if (estado.linhas) {
      const linhas = linhasDaVista(v, agora, i);
      desenharLinhas(ctx, linhas.map((l) => l.map((p) => paraTela(v, p.x, p.y))));
    }
    desenharEletroima(ctx, v, estado.corrente);
    const rotuloIma = paraTela(v, -ELETROIMA.comprimento / 2, ELETROIMA.bobina.altura / 2 + 0.006);
    desenharTexto(ctx, `Eletroímã · ${f1.format(estado.corrente)} A`, rotuloIma.x, rotuloIma.y, { tamanho: v.tipo === 'estacao' ? 11 : 12 });
    const maxApoio = v.tipo === 'estacao' ? APOIO_MAXIMO.comparar : APOIO_MAXIMO.pendulos;
    desenharTrilho(ctx, v, -0.005, maxApoio + 0.008);
    const r = RAIO_AMOSTRA * v.escala;
    for (const a of v.amostras) {
      const pos = posicaoAmostra(a);
      const c = desenharPendulo(ctx, v, a, pos, { selecionada: a === sel && (aba === 'pendulos' || v.tipo === 'estacao') });
      const F = forcas.get(a.id) ?? { x: 0, y: 0 };
      desenharForca(ctx, c, F, 'F');
      if (a.verDentro || (aba === 'comparar' && estado.dentroTodas)) {
        const R = Math.max(24, Math.min(46, v.caixa.w * 0.11));
        const lupa = posicaoLupa(c, r, R, v.caixa);
        desenharLupa(ctx, lupa, R, a, c, infoLupa(a, campoIma(pos.x, pos.y)));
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
    if (lev.amostra.verDentro) {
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
    } else if (dentroDoEletroima(ponta.x, ponta.y)) return ['Gaussímetro', 'dentro do ímã'];
    const b = campoDaVista(v)(ponta.x, ponta.y);
    let onde = 'no ar';
    if (v.tipo === 'super') {
      if (Math.hypot(ponta.x, ponta.y + estado.levitacao.h) < ESFERA_SUPER.raio) onde = 'dentro do supercondutor';
    } else {
      for (const a of v.amostras) {
        const p = posicaoAmostra(a);
        if (Math.hypot(ponta.x - p.x, ponta.y - p.y) < RAIO_AMOSTRA) onde = `dentro: ${nomeDaAmostra(a)}`;
      }
    }
    return [`|B| = ${formatarCampoT(Math.hypot(b.bx, b.by))}`, onde];
  }

  function redesenhar(agora) {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, largura, altura);
    vistas = calcularVistas();
    vistas.forEach((v, i) => {
      // (no celular, a única estação mostrada guarda o número do material)
      if (v.tipo === 'pendulos' || v.tipo === 'estacao') desenharVistaPendulos(v, agora, v.indice ?? i);
      else if (v.tipo === 'super') desenharVistaSuper(v, agora);
      else desenharVistaGrafite(v);
    });
    if (estado.gaussimetro && (aba === 'pendulos' || aba === 'super')) {
      const v = vistas[0];
      const s = estado.sonda[aba];
      desenharGaussimetro(ctx, paraTela(v, s.x, s.y), leituraGaussimetro(v, s), arrasto?.tipo === 'sonda');
    }
  }

  // ---- Painel ----
  function atualizarPainel() {
    for (const b of raiz.querySelectorAll('[data-aba]')) b.setAttribute('aria-selected', String(b.dataset.aba === aba));
    raiz.querySelector('.cena-mt').classList.toggle('comparando', aba === 'comparar');
    for (const b of raiz.querySelectorAll('[data-estacao]')) b.setAttribute('aria-selected', String(Number(b.dataset.estacao) === estacao));
    for (const el of raiz.querySelectorAll('[data-para]')) el.hidden = !el.dataset.para.split(' ').includes(aba);
    const marcar = (acao, ligado) => $(`[data-acao="${acao}"]`).setAttribute('aria-pressed', String(ligado));
    marcar('linhas', estado.linhas);
    marcar('gaussimetro', estado.gaussimetro);
    marcar('tamanho-real', !estado.ampliar);
    marcar('dentro-todas', estado.dentroTodas);
    marcar('dentro-levitacao', estado.levitacao.amostra.verDentro);
    $('[data-acao="corrente"]').value = String(estado.corrente);
    saida('corrente').textContent = `${f1.format(estado.corrente)} A`;
    $('[data-acao="adicionar"]').disabled = estado.amostras.length >= MAX_AMOSTRAS;
    $('[data-acao="adicionar"]').title = estado.amostras.length >= MAX_AMOSTRAS ? `Máximo de ${MAX_AMOSTRAS} amostras.` : '';
    $('[data-acao="material-placa"]').value = estado.placa.material;
    const tl = estado.levitacao.amostra.temperaturaSuper;
    $('[data-acao="temp-levitacao"]').value = String(tl);
    saida('temp-levitacao').textContent = `${Math.round(tl)} K`;
    saida('resposta').hidden = !estado.resposta;
    $('[data-acao="resposta"]').setAttribute('aria-expanded', String(estado.resposta));
    $('[data-acao="resposta"]').textContent = estado.resposta ? 'Esconder resposta' : 'Ver resposta';

    // aviso do efeito ampliado
    const aviso = saida('aviso');
    const ampliados = amostrasDaAba().some(ehAmpliado);
    aviso.hidden = !ampliados;
    aviso.textContent = estado.ampliar ? AVISO_AMPLIADO : AVISO_TAMANHO_REAL;
    aviso.classList.toggle('real', !estado.ampliar);

    // amostra selecionada
    const a = selecionada();
    const caixa = saida('amostra');
    caixa.hidden = !a;
    if (a) {
      saida('nome-amostra').textContent = nomeDaAmostra(a);
      const ferro = a.material === 'ferro';
      const ferromagnetico = ehFerromagnetico(a.material);
      const sup = a.material === 'supercondutor';
      const mostrar = (campo, sim) => {
        $(`[data-campo="${campo}"]`).hidden = !sim;
      };
      mostrar('material', aba === 'pendulos');
      mostrar('remover', aba === 'pendulos');
      mostrar('tipo-ferro', ferro);
      mostrar('temp-ferro', ferromagnetico);
      mostrar('temp-super', sup);
      mostrar('desmagnetizar', ferro && a.tipoFerro === 'aco');
      $('[data-acao="material"]').value = a.material;
      marcar('ferro-doce', a.tipoFerro === 'doce');
      marcar('aco', a.tipoFerro === 'aco');
      marcar('ver-dentro', a.verDentro);
      if (ferromagnetico) {
        // cada material tem a sua faixa (o gadolínio precisa de frio; o cobalto, de muito calor)
        const faixa = MATERIAIS[a.material].temperatura;
        const controle = $('[data-acao="temp-ferro"]');
        controle.min = String(faixa.min);
        controle.max = String(faixa.max);
      }
      $('[data-acao="temp-ferro"]').value = String(a.temperaturaFerro);
      saida('temp-ferro').textContent = `${Math.round(a.temperaturaFerro)} °C`;
      $('[data-acao="temp-super"]').value = String(a.temperaturaSuper);
      saida('temp-super').textContent = `${Math.round(a.temperaturaSuper)} K`;
    }
    atualizarExplicacao();
    atualizarLeituras();
  }

  function atualizarExplicacao() {
    let chave;
    let nota = '';
    if (aba === 'super') {
      chave = 'super';
    } else if (aba === 'grafite') {
      chave = chaveDescricao(estado.placa.material);
    } else {
      const a = selecionada() ?? amostrasDaAba()[0];
      if (!a) {
        chave = null;
      } else {
        chave = chaveDescricao(a.material);
        const { classe } = comportamento(a);
        const mat = MATERIAIS[a.material];
        if (ehFerromagnetico(a.material) && classe !== 'ferro') {
          nota = `Acima de ${mat.tc} °C (temperatura de Curie), ${mat.nomeNaFrase} se comporta como paramagnético. A susceptibilidade segue a lei de Curie–Weiss, χ = C/(T − Tc), e fica pequena longe de Tc: agora χ ≈ ${new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 2 }).format(comportamento(a).chi)}. Este efeito não é ampliado.`;
        } else if (a.material === 'neodimio' && !a.imantado) {
          nota = 'Este ímã de neodímio passou da temperatura de Curie e perdeu a magnetização. Resfriado longe de outros ímãs, ele não volta a ser ímã: os domínios ficam desalinhados. Ainda é atraído pelo eletroímã, como o ferro, mas para magnetizá-lo de novo seria preciso um campo de uns 3 T.';
        } else if (a.material === 'gadolinio' && classe === 'ferro') {
          nota = `O gadolínio só é ferromagnético abaixo de uns ${mat.tc} °C: num dia quente, ele já é paramagnético.`;
        } else if (a.material === 'ferro' && a.tipoFerro === 'aco' && Math.hypot(a.rem.x, a.rem.y) > 1e4) {
          nota = 'Este aço ficou magnetizado: virou um ímã fraco, mesmo longe do eletroímã.';
        } else if (a.material === 'supercondutor' && classe === 'normal') {
          nota = `Acima de ${MATERIAIS.supercondutor.tc} K (temperatura crítica), este material não é supercondutor e quase não reage ao ímã.`;
        }
      }
    }
    const d = chave ? DESCRICOES[chave] : null;
    $('.mt-explica').hidden = !d;
    if (d) {
      saida('titulo-explica').textContent = d.titulo;
      saida('texto-explica').textContent = d.texto;
    }
    saida('nota-explica').hidden = !nota;
    saida('nota-explica').textContent = nota;
  }

  /** Textos que mudam com a animação (força, ângulo, alturas). */
  function atualizarLeituras() {
    const est = saida('estado');
    if (aba === 'grafite') {
      const m = estado.placa.material;
      const h = alturaPlaca(m);
      const nome = MATERIAIS[m].nome;
      est.hidden = false;
      if (h !== null) {
        est.textContent = `A placa de ${nome.toLowerCase()} levita a ${f2.format(h * 1000)} mm da grade: a repulsão diamagnética vence o peso. Aqui o efeito é real, sem ampliação: o grafite pirolítico é um dos materiais diamagnéticos mais fortes, e o campo dos ímãs de neodímio muda muito em pouca distância.`;
      } else if (MATERIAIS[m].chi > 0) {
        est.textContent = `O ${nome.toLowerCase()} é paramagnético: é atraído (muito fracamente) e fica apoiado nos ímãs.`;
      } else {
        est.textContent = `A placa de ${nome.toLowerCase()} não levita: ela é repelida, mas a força é fraca demais para vencer o peso.`;
      }
    } else if (aba === 'super') {
      const lev = estado.levitacao;
      const { classe } = comportamento(lev.amostra);
      const gap = (lev.h - ESFERA_SUPER.raio) * 1000;
      est.hidden = false;
      est.textContent =
        classe === 'super'
          ? `Abaixo da temperatura crítica (${MATERIAIS.supercondutor.tc} K): o supercondutor expulsa o campo (efeito Meissner) e flutua a ${f1.format(gap)} mm acima do ímã.`
          : `Acima da temperatura crítica (${MATERIAIS.supercondutor.tc} K): o material deixa de ser supercondutor, o campo entra nele e ele cai sobre o ímã.`;
    } else {
      est.hidden = true;
    }
    const a = selecionada();
    if (a) {
      const F = forcas.get(a.id) ?? { x: 0, y: 0 };
      const f = Math.hypot(F.x, F.y);
      const sentido = f < 1e-12 ? '' : F.x < 0 ? ' (atração: para o ímã)' : ' (repulsão: para longe do ímã)';
      const p = posicaoAmostra(a);
      const b = campoIma(p.x, p.y);
      const angulo = Math.abs((a.theta * 180) / Math.PI);
      const partes = [
        `Força magnética: ${formatarForca(f)}${sentido}${estado.ampliar && ehAmpliado(a) ? `, ampliada ${FATOR_AMPLIACAO}×` : ''}.`,
        `Desvio do fio: ${f1.format(angulo)}°.`,
        `Campo do ímã no centro da amostra: ${formatarCampoT(Math.hypot(b.bx, b.by))}.`,
      ];
      if (ehFerromagnetico(a.material) && comportamento(a).classe !== 'ferro') {
        // pêndulo de Curie: a força abaixo de Tc e a de agora, no mesmo lugar
        const fria = forcaAbaixoDeTc(a, campoIma, p.x, p.y);
        const ff = Math.hypot(fria.x, fria.y);
        // (sem ampliação: é a mesma força mostrada acima)
        partes.push(
          `No mesmo lugar, abaixo de Tc (a ${Math.round(temperaturaDeReferencia(a.material))} °C): ${formatarForca(ff)}; agora: ${formatarForca(f)}.`,
        );
        if (f > 0) partes.push(mensagemCurie(a.material, ff / f));
      }
      if (a.contato) partes.push('Encostou no ímã.');
      saida('leitura').textContent = partes.join(' ');
    }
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
      }
    }
    requestAnimationFrame(quadro);
  }

  // ---- Toque e mouse ----
  function ponteiro(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function alvoEm(p) {
    const folga = 12;
    if (estado.gaussimetro && (aba === 'pendulos' || aba === 'super')) {
      const v = vistas[0];
      const s = paraTela(v, estado.sonda[aba].x, estado.sonda[aba].y);
      // ponta e haste (para cima e para a direita)
      for (let t = 0; t <= 68; t += 6) {
        if (Math.hypot(p.x - (s.x + t * Math.SQRT1_2), p.y - (s.y - t * Math.SQRT1_2)) < folga) return { tipo: 'sonda', v };
      }
    }
    for (const v of vistas) {
      if (v.tipo === 'pendulos' || v.tipo === 'estacao') {
        for (const a of v.amostras) {
          const pos = posicaoAmostra(a);
          const c = paraTela(v, pos.x, pos.y);
          if (Math.hypot(p.x - c.x, p.y - c.y) < RAIO_AMOSTRA * v.escala + folga) return { tipo: 'amostra', v, amostra: a };
        }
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
    const m = paraMundo(alvo.v, p.x, p.y);
    arrasto = { ...alvo, id: ev.pointerId };
    if (alvo.tipo === 'amostra') {
      estado.selecionada[aba] = alvo.amostra.id;
      arrasto.dx = alvo.amostra.px - m.x;
      alvo.amostra.segurada = true;
      alvo.amostra.theta = 0;
      alvo.amostra.omega = 0;
      atualizarPainel();
    } else if (alvo.tipo === 'sonda') {
      arrasto.dx = estado.sonda[aba].x - m.x;
      arrasto.dy = estado.sonda[aba].y - m.y;
    }
    canvas.classList.add('arrastando');
  }

  function aoMover(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    const p = ponteiro(ev);
    const v = arrasto.v;
    const m = paraMundo(v, p.x, p.y);
    if (arrasto.tipo === 'amostra') {
      const max = v.tipo === 'estacao' ? APOIO_MAXIMO.comparar : APOIO_MAXIMO.pendulos;
      arrasto.amostra.px = Math.max(APOIO_MINIMO, Math.min(max, m.x + arrasto.dx));
      arrasto.amostra.theta = 0;
      arrasto.amostra.omega = 0;
    } else if (arrasto.tipo === 'sonda') {
      const w = v.mundo;
      estado.sonda[aba] = {
        x: Math.max(w.x0, Math.min(w.x1, m.x + arrasto.dx)),
        y: Math.max(w.y0, Math.min(w.y1, m.y + arrasto.dy)),
      };
    } else if (arrasto.tipo === 'levitacao') {
      estado.levitacao.h = Math.max(ESFERA_SUPER.raio, Math.min(0.085, -m.y));
      estado.levitacao.v = 0;
    } else if (arrasto.tipo === 'placa') {
      const y0 = paraTela(v, 0, 0).y;
      estado.placa.z = Math.max(0, Math.min(0.0045, (y0 - p.y) / (EXAGERO_PLACA * v.escala)));
      estado.placa.v = 0;
    }
  }

  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    if (arrasto.tipo === 'amostra') arrasto.amostra.segurada = false;
    arrasto = null;
    canvas.classList.remove('arrastando');
  }

  // ---- Botões e controles ----
  function mudarAba(nova) {
    aba = nova;
    arrasto = null;
    atualizarPainel();
  }

  function adicionarAmostra() {
    if (estado.amostras.length >= MAX_AMOSTRAS) return;
    const material = $('[data-acao="novo-material"]').value;
    // num lugar livre do trilho, longe das outras
    const ocupados = estado.amostras.map((a) => a.px);
    let px = 0.05;
    for (const cand of [0.05, 0.09, 0.13, 0.16, 0.07, 0.11]) {
      if (ocupados.every((o) => Math.abs(o - cand) > 0.025)) {
        px = cand;
        break;
      }
    }
    const a = criarAmostra(material, px);
    estado.amostras.push(a);
    estado.selecionada.pendulos = a.id;
  }

  /** Celular: mostra o quadro de outro material (e o seleciona). */
  function mudarEstacao(i) {
    estacao = (i + COMPARAR.length) % COMPARAR.length;
    estado.selecionada.comparar = estado.comparacao[estacao].id;
    arrasto = null;
    atualizarPainel();
  }

  function aoClicar(ev) {
    const aba0 = ev.target.closest('[data-aba]');
    if (aba0) {
      mudarAba(aba0.dataset.aba);
      return;
    }
    const est = ev.target.closest('[data-estacao]');
    if (est) {
      mudarEstacao(Number(est.dataset.estacao));
      return;
    }
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) return;
    const acao = botao.dataset.acao;
    const a = selecionada();
    if (acao === 'estacao-anterior' || acao === 'estacao-seguinte') {
      mudarEstacao(estacao + (acao === 'estacao-seguinte' ? 1 : -1));
      return;
    }
    if (acao === 'adicionar') adicionarAmostra();
    else if (acao === 'linhas') estado.linhas = !estado.linhas;
    else if (acao === 'gaussimetro') estado.gaussimetro = !estado.gaussimetro;
    else if (acao === 'tamanho-real') estado.ampliar = !estado.ampliar;
    else if (acao === 'dentro-todas') estado.dentroTodas = !estado.dentroTodas;
    else if (acao === 'dentro-levitacao') estado.levitacao.amostra.verDentro = !estado.levitacao.amostra.verDentro;
    else if (acao === 'recolocar') {
      estado.comparacao = criarComparacao();
      estado.selecionada.comparar = estado.comparacao[0].id;
      if (ehCelular()) estado.selecionada.comparar = estado.comparacao[estacao].id;
    } else if (acao === 'resposta') estado.resposta = !estado.resposta;
    else if (acao === 'soltar-placa') {
      estado.placa.z = 0.004;
      estado.placa.v = 0;
    } else if (acao === 'resfriar') estado.levitacao.amostra.temperaturaSuper = 77;
    else if (acao === 'aquecer') estado.levitacao.amostra.temperaturaSuper = 120;
    else if (acao === 'ver-dentro' && a) a.verDentro = !a.verDentro;
    else if (acao === 'ferro-doce' && a) a.tipoFerro = 'doce';
    else if (acao === 'aco' && a) a.tipoFerro = 'aco';
    else if (acao === 'desmagnetizar' && a) a.rem = { x: 0, y: 0 };
    else if (acao === 'remover' && a && aba === 'pendulos') {
      estado.amostras = estado.amostras.filter((x) => x !== a);
      estado.selecionada.pendulos = estado.amostras[0]?.id ?? null;
    } else return;
    atualizarPainel();
  }

  function aoMudar(ev) {
    const el = ev.target;
    const acao = el.dataset?.acao;
    const a = selecionada();
    if (acao === 'corrente') {
      estado.corrente = Number(el.value);
      campoIma = campoDoEletroima(estado.corrente);
    } else if (acao === 'material' && a) {
      trocarMaterial(a, el.value);
    } else if (acao === 'temp-ferro' && a) a.temperaturaFerro = Number(el.value);
    else if (acao === 'temp-super' && a) a.temperaturaSuper = Number(el.value);
    else if (acao === 'temp-levitacao') estado.levitacao.amostra.temperaturaSuper = Number(el.value);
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
