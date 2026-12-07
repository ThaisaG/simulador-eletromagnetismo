/**
 * Módulo Campo Magnético: ímã arrastável e girável, grade de bússolas,
 * sensor de campo em µT e linhas de campo.
 *
 * O desenho é feito em Canvas 2D e só acontece quando algo muda
 * (não há animação contínua), para economizar bateria em celulares simples.
 */
import {
  campoDipolo,
  linhaDeCampo,
  modulo,
  teslaParaMicrotesla,
} from './fisica.js';

/** Tamanho real do ímã, em metros. */
const COMPRIMENTO_IMA = 0.08;
const LARGURA_IMA = 0.02;
/** Largura (em metros) da menor dimensão visível da tela. */
const LARGURA_VISIVEL = 0.3;
/** Distância entre bússolas, em pixels de tela. */
const ESPACO_BUSSOLAS = 46;
/** Constantes C (m) das linhas de campo r = C·sen²θ. */
const CONSTANTES_LINHAS = [0.05, 0.07, 0.1, 0.14, 0.2, 0.29, 0.42, 0.62, 0.9];

const CORES = {
  fundo: '#fbf8f1',
  norte: '#c62828',
  sul: '#1f4e8c',
  linha: 'rgba(60, 72, 88, 0.55)',
  bussolaAro: 'rgba(60, 60, 60, 0.35)',
  sensor: '#2e7d32',
  texto: '#1d1d1d',
};

const formatoMicrotesla = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});
const formatoInteiro = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
});

/** Formata um valor de campo (em µT) no padrão brasileiro. */
export function formatarMicrotesla(uT) {
  const f = uT >= 100 ? formatoInteiro : formatoMicrotesla;
  return `${f.format(uT)} µT`;
}

export function montarCampoMagnetico(raiz) {
  raiz.innerHTML = `
    <section class="simulacao" aria-labelledby="titulo-sim">
      <header class="barra-topo">
        <a class="voltar" href="#/">← Início</a>
        <h1 id="titulo-sim">Campo Magnético</h1>
      </header>
      <p class="dica">
        Arraste o <strong>ímã</strong> para movê-lo e a <strong>bolinha
        redonda</strong> na ponta dele para girá-lo. Arraste o
        <strong>sensor</strong> verde para medir o campo.
      </p>
      <div class="area-canvas">
        <canvas tabindex="0"
          aria-label="Área da simulação: um ímã, bússolas e um sensor de campo magnético. Use as setas do teclado para mover o ímã."></canvas>
      </div>
      <div class="controles" role="group" aria-label="Controles da simulação">
        <button type="button" class="botao" data-acao="linhas" aria-pressed="false">
          Mostrar linhas<span class="longo"> de campo</span>
        </button>
        <button type="button" class="botao" data-acao="girar-esq" aria-label="Girar o ímã para a esquerda">↺<span class="longo"> Girar</span></button>
        <button type="button" class="botao" data-acao="girar-dir" aria-label="Girar o ímã para a direita">↻<span class="longo"> Girar</span></button>
        <button type="button" class="botao secundario" data-acao="reiniciar">Reiniciar</button>
        <label class="controle-forca">
          <span>Força do ímã</span>
          <input type="range" min="0.2" max="3" step="0.1" value="1" data-acao="forca">
          <output data-saida="forca">1,0 A·m²</output>
        </label>
        <p class="leitura">
          Sensor: <strong data-saida="sensor">—</strong>
        </p>
      </div>
    </section>
  `;

  const canvas = raiz.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const botaoLinhas = raiz.querySelector('[data-acao="linhas"]');
  const entradaForca = raiz.querySelector('[data-acao="forca"]');
  const saidaForca = raiz.querySelector('[data-saida="forca"]');
  const saidaSensor = raiz.querySelector('[data-saida="sensor"]');

  // ---- Estado (posições em metros, origem no centro do canvas) ----
  const estadoInicial = () => ({
    ima: { x: 0, y: 0, angulo: 0, momento: 1 },
    sensor: { x: 0.07, y: 0.05 },
    mostrarLinhas: false,
  });
  let estado = estadoInicial();

  let largura = 0; // pixels CSS
  let altura = 0;
  let escala = 1; // pixels por metro
  let desenhoPendente = false;
  let arrasto = null; // { tipo, dx, dy, id }

  // ---- Conversões de coordenadas ----
  const paraTela = (x, y) => ({
    x: largura / 2 + x * escala,
    y: altura / 2 + y * escala,
  });
  const paraMundo = (px, py) => ({
    x: (px - largura / 2) / escala,
    y: (py - altura / 2) / escala,
  });

  /** Posição (em pixels) da alça de rotação, além do polo Norte. */
  function posicaoAlca() {
    const { ima } = estado;
    const c = paraTela(ima.x, ima.y);
    const d = (COMPRIMENTO_IMA / 2) * escala + 24;
    return {
      x: c.x + d * Math.cos(ima.angulo),
      y: c.y + d * Math.sin(ima.angulo),
    };
  }

  /** O ponto (em metros) está dentro do ímã (com uma folga, em metros)? */
  function dentroDoIma(x, y, folga = 0) {
    const { ima } = estado;
    const dx = x - ima.x;
    const dy = y - ima.y;
    const c = Math.cos(ima.angulo);
    const s = Math.sin(ima.angulo);
    const xl = dx * c + dy * s;
    const yl = -dx * s + dy * c;
    return (
      Math.abs(xl) <= COMPRIMENTO_IMA / 2 + folga &&
      Math.abs(yl) <= LARGURA_IMA / 2 + folga
    );
  }

  /** Mantém ímã e sensor dentro da área visível. */
  function limitarPosicoes() {
    const mx = largura / 2 / escala;
    const my = altura / 2 / escala;
    for (const obj of [estado.ima, estado.sensor]) {
      obj.x = Math.max(-mx, Math.min(mx, obj.x));
      obj.y = Math.max(-my, Math.min(my, obj.y));
    }
  }

  // ---- Desenho ----
  function pedirDesenho() {
    if (desenhoPendente) return;
    desenhoPendente = true;
    requestAnimationFrame(() => {
      desenhoPendente = false;
      desenhar();
    });
  }

  function desenhar() {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, largura, altura);
    if (estado.mostrarLinhas) desenharLinhas();
    desenharBussolas();
    desenharIma();
    desenharSensor();
  }

  function desenharLinhas() {
    const { ima } = estado;
    const raioInicio = COMPRIMENTO_IMA * 0.35;
    ctx.save();
    ctx.strokeStyle = CORES.linha;
    ctx.fillStyle = CORES.linha;
    ctx.lineWidth = 1.5;

    for (const C of CONSTANTES_LINHAS) {
      const theta0 = Math.asin(Math.sqrt(Math.min(1, raioInicio / C)));
      for (const lado of [1, -1]) {
        const pts = linhaDeCampo(ima, C, theta0, lado, 72).map((p) =>
          paraTela(p.x, p.y),
        );
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
        // setas no meio da linha e a 1/4 e 3/4, indicando o sentido de B
        for (const f of [0.25, 0.5, 0.75]) {
          const i = Math.round(f * (pts.length - 1));
          desenharSeta(pts[i], pts[i + 1]);
        }
      }
    }

    // Linhas retas ao longo do eixo do ímã, saindo do Norte e chegando ao Sul
    const c = paraTela(ima.x, ima.y);
    const ux = Math.cos(ima.angulo);
    const uy = Math.sin(ima.angulo);
    const meio = (COMPRIMENTO_IMA / 2) * escala;
    const longe = Math.hypot(largura, altura);
    for (const sinal of [1, -1]) {
      const ini = { x: c.x + sinal * meio * ux, y: c.y + sinal * meio * uy };
      const fim = { x: c.x + sinal * longe * ux, y: c.y + sinal * longe * uy };
      ctx.beginPath();
      ctx.moveTo(ini.x, ini.y);
      ctx.lineTo(fim.x, fim.y);
      ctx.stroke();
      // no lado Norte o campo se afasta do ímã; no lado Sul, se aproxima
      const p = { x: c.x + sinal * (meio + 60) * ux, y: c.y + sinal * (meio + 60) * uy };
      const q = { x: p.x + ux, y: p.y + uy };
      desenharSeta(p, q);
    }
    ctx.restore();
  }

  function desenharSeta(a, b) {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const t = 7;
    ctx.beginPath();
    ctx.moveTo(a.x + t * Math.cos(ang), a.y + t * Math.sin(ang));
    ctx.lineTo(a.x + t * Math.cos(ang + 2.5), a.y + t * Math.sin(ang + 2.5));
    ctx.lineTo(a.x + t * Math.cos(ang - 2.5), a.y + t * Math.sin(ang - 2.5));
    ctx.closePath();
    ctx.fill();
  }

  function desenharBussolas() {
    const { ima } = estado;
    const colunas = Math.floor(largura / ESPACO_BUSSOLAS);
    const linhas = Math.floor(altura / ESPACO_BUSSOLAS);
    const x0 = (largura - (colunas - 1) * ESPACO_BUSSOLAS) / 2;
    const y0 = (altura - (linhas - 1) * ESPACO_BUSSOLAS) / 2;
    const raio = ESPACO_BUSSOLAS * 0.36;
    const folga = raio / escala;

    for (let i = 0; i < colunas; i++) {
      for (let j = 0; j < linhas; j++) {
        const px = x0 + i * ESPACO_BUSSOLAS;
        const py = y0 + j * ESPACO_BUSSOLAS;
        const p = paraMundo(px, py);
        if (dentroDoIma(p.x, p.y, folga)) continue;
        const b = campoDipolo(ima, p.x, p.y);
        desenharBussola(px, py, raio, Math.atan2(b.by, b.bx));
      }
    }
  }

  function desenharBussola(px, py, raio, ang) {
    ctx.beginPath();
    ctx.arc(px, py, raio, 0, Math.PI * 2);
    ctx.fillStyle = estado.mostrarLinhas ? 'rgba(255,255,255,0.6)' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = CORES.bussolaAro;
    ctx.lineWidth = 1;
    ctx.stroke();

    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const comp = raio * 0.85;
    const meia = raio * 0.25;
    // metade Norte da agulha (vermelha): aponta no sentido de B
    ctx.beginPath();
    ctx.moveTo(px + comp * c, py + comp * s);
    ctx.lineTo(px - meia * s, py + meia * c);
    ctx.lineTo(px + meia * s, py - meia * c);
    ctx.closePath();
    ctx.fillStyle = CORES.norte;
    ctx.fill();
    // metade Sul da agulha (cinza)
    ctx.beginPath();
    ctx.moveTo(px - comp * c, py - comp * s);
    ctx.lineTo(px - meia * s, py + meia * c);
    ctx.lineTo(px + meia * s, py - meia * c);
    ctx.closePath();
    ctx.fillStyle = '#9e9e9e';
    ctx.fill();
  }

  function desenharIma() {
    const { ima } = estado;
    const c = paraTela(ima.x, ima.y);
    const L = COMPRIMENTO_IMA * escala;
    const W = LARGURA_IMA * escala;

    // alça de rotação
    const alca = posicaoAlca();
    ctx.save();
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(c.x + (L / 2) * Math.cos(ima.angulo), c.y + (L / 2) * Math.sin(ima.angulo));
    ctx.lineTo(alca.x, alca.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(alca.x, alca.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(alca.x, alca.y, 5.5, -2.2, 1.4);
    ctx.stroke();
    ctx.restore();

    // corpo do ímã: metade Sul (azul) e metade Norte (vermelha)
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(ima.angulo);
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = CORES.sul;
    ctx.fillRect(-L / 2, -W / 2, L / 2, W);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = CORES.norte;
    ctx.fillRect(0, -W / 2, L / 2, W);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-L / 2, -W / 2, L, W);

    // letras sempre "em pé" para facilitar a leitura
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(12, Math.round(W * 0.6))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [letra, x] of [['N', L / 4], ['S', -L / 4]]) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(-ima.angulo);
      ctx.fillText(letra, 0, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  function desenharSensor() {
    const { sensor } = estado;
    const p = paraTela(sensor.x, sensor.y);
    const dentro = dentroDoIma(sensor.x, sensor.y);
    const b = campoDipolo(estado.ima, sensor.x, sensor.y);
    const uT = teslaParaMicrotesla(modulo(b));
    const texto = dentro ? 'dentro do ímã' : `B = ${formatarMicrotesla(uT)}`;
    saidaSensor.textContent = dentro ? 'dentro do ímã' : formatarMicrotesla(uT);

    ctx.save();
    // seta indicando a direção de B no ponto do sensor
    if (!dentro) {
      const ang = Math.atan2(b.by, b.bx);
      const fim = { x: p.x + 34 * Math.cos(ang), y: p.y + 34 * Math.sin(ang) };
      ctx.strokeStyle = CORES.sensor;
      ctx.fillStyle = CORES.sensor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(fim.x, fim.y);
      ctx.stroke();
      desenharSeta(fim, { x: fim.x + Math.cos(ang), y: fim.y + Math.sin(ang) });
    }

    // corpo do sensor
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(46, 125, 50, 0.18)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = CORES.sensor;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = CORES.sensor;
    ctx.fill();

    // etiqueta com o valor
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const larguraTexto = ctx.measureText(texto).width + 16;
    const { ex, ey } = posicaoEtiqueta(p, larguraTexto, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = CORES.sensor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ex, ey, larguraTexto, 28, 6);
    else ctx.rect(ex, ey, larguraTexto, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CORES.texto;
    ctx.textAlign = 'left';
    ctx.fillText(texto, ex + 8, ey + 14.5);
    ctx.restore();
  }

  /**
   * Escolhe onde pôr a etiqueta do sensor: a primeira posição (acima à
   * direita, abaixo à direita, acima à esquerda, abaixo à esquerda) que
   * caiba na tela e não cubra o ímã.
   */
  function posicaoEtiqueta(p, w, h) {
    const { ima } = estado;
    const c = paraTela(ima.x, ima.y);
    const alca = posicaoAlca();
    // retângulo que envolve o ímã e a alça de rotação, em pixels
    const xs = [alca.x, 2 * c.x - alca.x];
    const ys = [alca.y, 2 * c.y - alca.y];
    const meiaLarg = (LARGURA_IMA / 2) * escala + 12;
    const caixa = {
      x0: Math.min(...xs) - meiaLarg,
      x1: Math.max(...xs) + meiaLarg,
      y0: Math.min(...ys) - meiaLarg,
      y1: Math.max(...ys) + meiaLarg,
    };
    const candidatos = [
      { ex: p.x + 22, ey: p.y - 34 },
      { ex: p.x + 22, ey: p.y + 20 },
      { ex: p.x - 22 - w, ey: p.y - 34 },
      { ex: p.x - 22 - w, ey: p.y + 20 },
    ];
    const cabe = (q) =>
      q.ex >= 4 && q.ex + w <= largura - 4 && q.ey >= 4 && q.ey + h <= altura - 4;
    const livre = (q) =>
      q.ex > caixa.x1 || q.ex + w < caixa.x0 || q.ey > caixa.y1 || q.ey + h < caixa.y0;
    return (
      candidatos.find((q) => cabe(q) && livre(q)) ??
      candidatos.find(cabe) ??
      candidatos[0]
    );
  }

  // ---- Tamanho do canvas ----
  function redimensionar() {
    const caixa = canvas.parentElement.getBoundingClientRect();
    largura = Math.max(1, Math.floor(caixa.width));
    altura = Math.max(1, Math.floor(caixa.height));
    // limita a densidade de pixels para não pesar em celulares simples
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    escala = Math.min(largura, altura) / LARGURA_VISIVEL;
    limitarPosicoes();
    desenhar();
  }

  // ---- Interação por toque e mouse (Pointer Events) ----
  function posicaoPonteiro(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function aoPressionar(ev) {
    const p = posicaoPonteiro(ev);
    const m = paraMundo(p.x, p.y);
    const s = paraTela(estado.sensor.x, estado.sensor.y);
    const alca = posicaoAlca();
    // toques têm área maior que cliques de mouse
    const alcance = ev.pointerType === 'touch' ? 28 : 18;

    if (Math.hypot(p.x - s.x, p.y - s.y) <= alcance) {
      arrasto = { tipo: 'sensor', dx: estado.sensor.x - m.x, dy: estado.sensor.y - m.y };
    } else if (Math.hypot(p.x - alca.x, p.y - alca.y) <= alcance) {
      arrasto = { tipo: 'girar' };
    } else if (dentroDoIma(m.x, m.y, 8 / escala)) {
      arrasto = { tipo: 'ima', dx: estado.ima.x - m.x, dy: estado.ima.y - m.y };
    } else {
      return;
    }
    arrasto.id = ev.pointerId;
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add('arrastando');
    ev.preventDefault();
  }

  function aoMover(ev) {
    if (!arrasto) {
      atualizarCursor(ev);
      return;
    }
    if (ev.pointerId !== arrasto.id) return;
    const p = posicaoPonteiro(ev);
    const m = paraMundo(p.x, p.y);
    if (arrasto.tipo === 'sensor') {
      estado.sensor.x = m.x + arrasto.dx;
      estado.sensor.y = m.y + arrasto.dy;
    } else if (arrasto.tipo === 'ima') {
      estado.ima.x = m.x + arrasto.dx;
      estado.ima.y = m.y + arrasto.dy;
    } else if (arrasto.tipo === 'girar') {
      let ang = Math.atan2(m.y - estado.ima.y, m.x - estado.ima.x);
      // "gruda" nos múltiplos de 45° para facilitar posições exatas
      const passo = Math.PI / 4;
      const proximo = Math.round(ang / passo) * passo;
      if (Math.abs(ang - proximo) < 0.06) ang = proximo;
      estado.ima.angulo = ang;
    }
    limitarPosicoes();
    pedirDesenho();
  }

  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    arrasto = null;
    canvas.classList.remove('arrastando');
  }

  function atualizarCursor(ev) {
    if (ev.pointerType !== 'mouse') return;
    const p = posicaoPonteiro(ev);
    const m = paraMundo(p.x, p.y);
    const s = paraTela(estado.sensor.x, estado.sensor.y);
    const alca = posicaoAlca();
    const sobre =
      Math.hypot(p.x - s.x, p.y - s.y) <= 18 ||
      Math.hypot(p.x - alca.x, p.y - alca.y) <= 18 ||
      dentroDoIma(m.x, m.y, 8 / escala);
    canvas.classList.toggle('arrastavel', sobre);
  }

  function aoTeclar(ev) {
    const passo = 0.005; // 5 mm
    const mapa = {
      ArrowLeft: [-passo, 0],
      ArrowRight: [passo, 0],
      ArrowUp: [0, -passo],
      ArrowDown: [0, passo],
    };
    if (mapa[ev.key]) {
      estado.ima.x += mapa[ev.key][0];
      estado.ima.y += mapa[ev.key][1];
    } else if (ev.key === 'q' || ev.key === 'Q') {
      girar(-1);
    } else if (ev.key === 'e' || ev.key === 'E') {
      girar(1);
    } else {
      return;
    }
    ev.preventDefault();
    limitarPosicoes();
    pedirDesenho();
  }

  function girar(sentido) {
    const passo = Math.PI / 12; // 15°
    estado.ima.angulo = Math.round(estado.ima.angulo / passo + sentido) * passo;
    pedirDesenho();
  }

  function atualizarBotaoLinhas() {
    botaoLinhas.setAttribute('aria-pressed', String(estado.mostrarLinhas));
    botaoLinhas.innerHTML = `${estado.mostrarLinhas ? 'Esconder' : 'Mostrar'} linhas<span class="longo"> de campo</span>`;
  }

  function atualizarForca() {
    const v = Number(entradaForca.value);
    estado.ima.momento = v;
    saidaForca.textContent = `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} A·m²`;
  }

  function aoClicar(ev) {
    const acao = ev.target.closest('[data-acao]')?.dataset.acao;
    if (acao === 'linhas') {
      estado.mostrarLinhas = !estado.mostrarLinhas;
      atualizarBotaoLinhas();
    } else if (acao === 'girar-esq') {
      girar(-1);
    } else if (acao === 'girar-dir') {
      girar(1);
    } else if (acao === 'reiniciar') {
      estado = estadoInicial();
      entradaForca.value = String(estado.ima.momento);
      atualizarForca();
      atualizarBotaoLinhas();
    } else {
      return;
    }
    pedirDesenho();
  }

  function aoMudarForca() {
    atualizarForca();
    pedirDesenho();
  }

  const controles = raiz.querySelector('.controles');
  canvas.addEventListener('pointerdown', aoPressionar);
  canvas.addEventListener('pointermove', aoMover);
  canvas.addEventListener('pointerup', aoSoltar);
  canvas.addEventListener('pointercancel', aoSoltar);
  canvas.addEventListener('keydown', aoTeclar);
  controles.addEventListener('click', aoClicar);
  entradaForca.addEventListener('input', aoMudarForca);

  const observador = new ResizeObserver(() => redimensionar());
  observador.observe(canvas.parentElement);
  redimensionar();

  // função de limpeza, chamada ao sair da página
  return () => {
    observador.disconnect();
    controles.removeEventListener('click', aoClicar);
    entradaForca.removeEventListener('input', aoMudarForca);
  };
}
