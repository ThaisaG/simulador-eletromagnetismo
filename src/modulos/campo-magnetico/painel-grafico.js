/**
 * Painel do gráfico do gaussímetro:
 *  - aba "B × tempo": Bx, By e |B| do gaussímetro escolhido, gravados enquanto
 *    o painel está aberto (10 medidas por segundo);
 *  - aba "B × distância": |B| ao longo da linha de medida, com a curva
 *    teórica sobreposta e a opção de escala log × log;
 *  - dados importados de um CSV (phyphox) aparecem no mesmo gráfico.
 * Os valores ficam guardados em µT e são mostrados na unidade escolhida no
 * mostrador do gaussímetro (µT, mT ou G).
 */
import { desenharGrafico } from './grafico.js';
import { UNIDADES, csvDistancia, csvTempo, inclinacaoLogLog } from './medidas.js';

/** Intervalo entre duas medidas na aba B × tempo (ms). */
const INTERVALO_MS = 100;
/** Quantas medidas guardar por gaussímetro (5 minutos). */
const MAX_AMOSTRAS = 3000;

const COR = {
  bx: '#c62828',
  by: '#1f4e8c',
  b: '#1d1d1d',
  teoria: '#7b1fa2',
  importado: '#ef6c00',
};

const formatoInclinacao = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * @param {HTMLElement} painel elemento .painel-grafico
 * @param {object} op
 * @param {() => Array<{id:number, leitura:{bx:number,by:number,b:number}|null}>} op.lerGaussimetros
 * @param {() => {id:number, nome:string, unidade:string}|null} op.gaussimetroDoGrafico
 * @param {() => Array<{d:number,b:number|null,bTeorico:number|null}>|null} op.medirLinha
 * @param {() => void} op.aoMudar chamado quando o painel abre ou fecha
 */
export function criarPainelGrafico(painel, op) {
  const $ = (sel) => painel.querySelector(sel);
  const tela = $('canvas');
  const ctx = tela.getContext('2d');
  const nota = $('[data-saida="nota-grafico"]');
  const abaTempo = $('[data-acao="aba-tempo"]');
  const abaDistancia = $('[data-acao="aba-distancia"]');
  const botaoGravar = $('[data-acao="gravar"]');
  const botaoZerar = $('[data-acao="zerar"]');
  const botaoLog = $('[data-acao="log"]');

  let aba = 'tempo';
  let log = false;
  let gravando = true;
  let relogio = null; // setInterval da gravação
  let t0 = 0; // instante (ms) que corresponde a t = 0
  let ultimoT = 0; // último tempo gravado (s)
  /** Séries B × tempo de cada gaussímetro: id → [{ t, bx, by, b }] (µT) */
  const series = new Map();
  let importado = null; // dados lidos de um CSV
  let medidaLinha = null; // cache da medida B × distância
  let aviso = ''; // mensagem curta (erro ao importar, etc.)
  let largura = 0;
  let altura = 0;

  // ---- Gravação B × tempo ----
  function deveGravar() {
    return !painel.hidden && aba === 'tempo' && gravando;
  }

  function atualizarRelogio() {
    if (deveGravar() && !relogio) {
      t0 = performance.now() - ultimoT * 1000; // continua de onde parou
      relogio = setInterval(gravarAmostra, INTERVALO_MS);
    } else if (!deveGravar() && relogio) {
      clearInterval(relogio);
      relogio = null;
    }
  }

  function gravarAmostra() {
    const t = (performance.now() - t0) / 1000;
    ultimoT = t;
    for (const { id, leitura } of op.lerGaussimetros()) {
      if (!series.has(id)) series.set(id, []);
      const s = series.get(id);
      s.push(leitura ? { t, ...leitura } : { t, bx: null, by: null, b: null });
      if (s.length > MAX_AMOSTRAS) s.splice(0, s.length - MAX_AMOSTRAS);
    }
    desenhar();
  }

  // ---- Desenho ----
  /** Unidade do gráfico: a do mostrador do gaussímetro escolhido. */
  const unidade = () => op.gaussimetroDoGrafico()?.unidade ?? 'uT';
  /** Converte µT para a unidade do gráfico (null continua null). */
  const conversor = (u) => {
    const f = UNIDADES[u].fator;
    return (v) => (v === null || v === undefined ? null : v * f);
  };

  function seriesTempo() {
    const gau = op.gaussimetroDoGrafico();
    const dados = gau ? series.get(gau.id) ?? [] : [];
    const c = conversor(unidade());
    const lista = [
      { nome: 'Bx', cor: COR.bx, pontos: dados.map((a) => ({ x: a.t, y: c(a.bx) })) },
      { nome: 'By', cor: COR.by, pontos: dados.map((a) => ({ x: a.t, y: c(a.by) })) },
      { nome: '|B|', cor: COR.b, pontos: dados.map((a) => ({ x: a.t, y: c(a.b) })) },
    ];
    if (importado?.tipo === 'tempo') {
      lista.push({
        nome: '|B| importado',
        cor: COR.importado,
        tracejado: true,
        pontos: importado.x.map((x, i) => ({ x, y: c(importado.b[i]) })),
      });
    }
    return { lista, gau, dados };
  }

  function seriesDistancia() {
    medidaLinha ??= op.medirLinha();
    const c = conversor(unidade());
    const lista = [];
    if (medidaLinha) {
      lista.push(
        { nome: '|B| simulado', cor: COR.b, pontos: medidaLinha.map((p) => ({ x: p.d, y: c(p.b) })) },
        {
          nome: 'teoria (dipolo ideal)',
          cor: COR.teoria,
          tracejado: true,
          pontos: medidaLinha.map((p) => ({ x: p.d, y: c(p.bTeorico) })),
        },
      );
    }
    if (importado?.tipo === 'distancia') {
      lista.push({
        nome: '|B| importado',
        cor: COR.importado,
        pontinhos: true,
        pontos: importado.x.map((x, i) => ({ x, y: c(importado.b[i]) })),
      });
    }
    return lista;
  }

  function desenhar() {
    if (painel.hidden || largura === 0) return;
    let textoNota = aviso;
    const rotuloY = `B (${UNIDADES[unidade()].simbolo})`;
    if (aba === 'tempo') {
      const { lista, gau, dados } = seriesTempo();
      desenharGrafico(ctx, {
        largura,
        altura,
        series: lista,
        rotuloX: 't (s)',
        rotuloY,
        zeroY: false,
        vazio: gau
          ? 'Gravando… mova a sonda ou os ímãs.'
          : 'Adicione um gaussímetro (menu Adicionar) para medir.',
      });
      if (!textoNota && gau) {
        textoNota = `${gau.nome}: ${dados.length} medidas${gravando ? '' : ' (pausado)'}`;
      }
    } else {
      const lista = seriesDistancia();
      desenharGrafico(ctx, {
        largura,
        altura,
        series: lista,
        rotuloX: 'distância a partir de A (cm)',
        rotuloY,
        log,
        vazio: 'Use Medir → "Medir ao longo de uma linha" e arraste na tela.',
      });
      if (!textoNota && medidaLinha) {
        if (log) {
          const validos = medidaLinha.filter((p) => p.b !== null && p.d > 0);
          const p = inclinacaoLogLog(validos.map((q) => q.d), validos.map((q) => q.b));
          textoNota = Number.isFinite(p)
            ? `Inclinação da reta: ${formatoInclinacao.format(p)} (B ∝ d^${formatoInclinacao.format(p)}). Para 1/r³, a inclinação é −3.`
            : '';
        } else {
          textoNota = 'Dica: comece a linha no centro do ímã e use a escala log.';
        }
      }
    }
    nota.textContent = textoNota;
  }

  function redimensionar() {
    const caixa = tela.parentElement.getBoundingClientRect();
    largura = Math.max(1, Math.floor(caixa.width));
    altura = Math.max(1, Math.floor(caixa.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    tela.width = Math.round(largura * dpr);
    tela.height = Math.round(altura * dpr);
    tela.style.width = `${largura}px`;
    tela.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenhar();
  }

  function atualizarBotoes() {
    abaTempo.setAttribute('aria-selected', String(aba === 'tempo'));
    abaDistancia.setAttribute('aria-selected', String(aba === 'distancia'));
    botaoGravar.hidden = aba !== 'tempo';
    botaoZerar.hidden = aba !== 'tempo';
    botaoLog.hidden = aba !== 'distancia';
    botaoGravar.textContent = gravando ? '⏸' : '▶';
    botaoGravar.setAttribute('aria-label', gravando ? 'Pausar a gravação' : 'Continuar a gravação');
    botaoLog.setAttribute('aria-pressed', String(log));
  }

  function mudarAba(nova) {
    aba = nova;
    aviso = '';
    atualizarBotoes();
    atualizarRelogio();
    desenhar();
  }

  function mostrar(novaAba) {
    const mudou = painel.hidden;
    painel.hidden = false;
    if (novaAba) aba = novaAba;
    atualizarBotoes();
    atualizarRelogio();
    if (mudou) {
      redimensionar();
      op.aoMudar();
    } else desenhar();
  }

  function esconder() {
    if (painel.hidden) return;
    painel.hidden = true;
    atualizarRelogio();
    op.aoMudar();
  }

  function zerar() {
    series.clear();
    ultimoT = 0;
    t0 = performance.now();
    aviso = '';
    desenhar();
  }

  function aoClicar(ev) {
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) return;
    const acao = botao.dataset.acao;
    if (acao === 'aba-tempo') mudarAba('tempo');
    else if (acao === 'aba-distancia') mudarAba('distancia');
    else if (acao === 'gravar') {
      gravando = !gravando;
      atualizarBotoes();
      atualizarRelogio();
      desenhar();
    } else if (acao === 'zerar') zerar();
    else if (acao === 'log') {
      log = !log;
      atualizarBotoes();
      desenhar();
    } else if (acao === 'fechar-grafico') esconder();
  }

  painel.addEventListener('click', aoClicar);
  const observador = new ResizeObserver(() => {
    if (!painel.hidden) redimensionar();
  });
  observador.observe(tela.parentElement);
  atualizarBotoes();

  return {
    mostrar,
    esconder,
    get visivel() {
      return !painel.hidden;
    },
    get aba() {
      return aba;
    },
    /** A linha de medida ou o campo mudou: refaz o gráfico B × distância. */
    linhaMudou() {
      medidaLinha = null;
      if (!painel.hidden && aba === 'distancia') desenhar();
    },
    /** Outro gaussímetro foi escolhido para o gráfico, ou a unidade mudou. */
    redesenhar: desenhar,
    gaussimetroRemovido(id) {
      series.delete(id);
      desenhar();
    },
    zerar,
    get importado() {
      return importado;
    },
    importar(dados, nome) {
      importado = { ...dados, nome };
      const quantos = dados.x.length.toLocaleString('pt-BR');
      mostrar(dados.tipo);
      aviso = `Importado: ${nome} (${quantos} medidas).`;
      desenhar();
    },
    removerImportado() {
      importado = null;
      aviso = '';
      desenhar();
    },
    mostrarAviso(texto) {
      aviso = texto;
      desenhar();
    },
    /** CSV dos dados da aba aberta (na unidade do mostrador), ou null se
     *  não houver dados. */
    exportar() {
      const u = unidade();
      if (aba === 'distancia') {
        medidaLinha ??= op.medirLinha();
        if (!medidaLinha) return null;
        return { nome: 'campo-magnetico-distancia.csv', texto: csvDistancia(medidaLinha, u) };
      }
      const gau = op.gaussimetroDoGrafico();
      const dados = gau ? series.get(gau.id) : null;
      if (!dados?.length) return null;
      const validos = dados.filter((a) => a.b !== null);
      return { nome: 'campo-magnetico-tempo.csv', texto: csvTempo(validos, u) };
    },
    destruir() {
      if (relogio) clearInterval(relogio);
      relogio = null;
      observador.disconnect();
      painel.removeEventListener('click', aoClicar);
    },
  };
}
