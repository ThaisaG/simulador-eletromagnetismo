import './estilo.css';
import { montarInicio } from './paginas/inicio.js';
import { montarCampoMagnetico } from './modulos/campo-magnetico/simulacao.js';
import { montarRessonancia } from './modulos/ressonancia/cena.js';
import { montarMateriais } from './modulos/materiais/cena.js';
import { aplicarVersao, htmlBotaoVersao, ligarBotaoVersao } from './versao.js';

/** Rotas simples baseadas em "#", que funcionam no GitHub Pages e offline. */
const ROTAS = {
  '#/': { montar: montarInicio, titulo: 'Laboratório de Eletromagnetismo' },
  '#/campo-magnetico': {
    montar: montarCampoMagnetico,
    titulo: 'Campo Magnético · Laboratório de Eletromagnetismo',
  },
  '#/campo-magnetico/ressonancia': {
    montar: montarRessonancia,
    titulo: 'Ressonância Magnética · Laboratório de Eletromagnetismo',
  },
  '#/campo-magnetico/materiais': {
    montar: montarMateriais,
    titulo: 'Materiais no campo magnético · Laboratório de Eletromagnetismo',
  },
};

const raiz = document.getElementById('app');
let desmontar = null;
let desligarVersao = null;

/** Põe o botão "Versão para celular" / "Versão para computador" no topo da tela. */
function colocarBotaoVersao() {
  const topo = raiz.querySelector('.barra-topo, .cabecalho');
  if (!topo) return;
  topo.insertAdjacentHTML('beforeend', htmlBotaoVersao());
  desligarVersao = ligarBotaoVersao(topo.lastElementChild);
}

function navegar() {
  const rota = ROTAS[location.hash] ?? ROTAS['#/'];
  if (desligarVersao) desligarVersao();
  if (desmontar) desmontar();
  document.title = rota.titulo;
  desmontar = rota.montar(raiz);
  colocarBotaoVersao();
  window.scrollTo(0, 0);
}

// na versão para celular aberta num computador, a página vira a moldura
if (!aplicarVersao(raiz)) {
  window.addEventListener('hashchange', navegar);
  navegar();
}
