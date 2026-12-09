import './estilo.css';
import { montarInicio } from './paginas/inicio.js';
import { montarCampoMagnetico } from './modulos/campo-magnetico/simulacao.js';
import { montarRessonancia } from './modulos/ressonancia/cena.js';
import { montarMateriais } from './modulos/materiais/cena.js';

/** Rotas simples baseadas em "#", que funcionam no GitHub Pages e offline. */
const ROTAS = {
  '#/': { montar: montarInicio, titulo: 'Simulador de Eletromagnetismo' },
  '#/campo-magnetico': {
    montar: montarCampoMagnetico,
    titulo: 'Campo Magnético · Simulador de Eletromagnetismo',
  },
  '#/campo-magnetico/ressonancia': {
    montar: montarRessonancia,
    titulo: 'Ressonância Magnética · Simulador de Eletromagnetismo',
  },
  '#/campo-magnetico/materiais': {
    montar: montarMateriais,
    titulo: 'Materiais no campo magnético · Simulador de Eletromagnetismo',
  },
};

const raiz = document.getElementById('app');
let desmontar = null;

function navegar() {
  const rota = ROTAS[location.hash] ?? ROTAS['#/'];
  if (desmontar) desmontar();
  document.title = rota.titulo;
  desmontar = rota.montar(raiz);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', navegar);
navegar();
