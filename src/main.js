import './estilo.css';
import { montarInicio } from './paginas/inicio.js';
import { montarSobre } from './paginas/sobre.js';
import { montarCampoMagnetico } from './modulos/campo-magnetico/simulacao.js';
import { montarRessonancia } from './modulos/ressonancia/cena.js';
import { montarMateriais } from './modulos/materiais/cena.js';
import { NOME_DO_APP } from './paginas/conteudo.js';

/**
 * Rotas simples baseadas em "#", que funcionam no GitHub Pages e offline.
 * Depois de "?" podem vir parâmetros, como #/campo-magnetico?cena=terra.
 */
const ROTAS = {
  '#/': { montar: montarInicio, titulo: NOME_DO_APP },
  '#/sobre': { montar: montarSobre, titulo: `Sobre · ${NOME_DO_APP}` },
  '#/campo-magnetico': {
    montar: montarCampoMagnetico,
    titulo: `Campo Magnético · ${NOME_DO_APP}`,
  },
  '#/campo-magnetico/ressonancia': {
    montar: montarRessonancia,
    titulo: `Ressonância Magnética · ${NOME_DO_APP}`,
  },
  '#/campo-magnetico/materiais': {
    montar: montarMateriais,
    titulo: `Materiais no campo magnético · ${NOME_DO_APP}`,
  },
};

const raiz = document.getElementById('app');
let desmontar = null;

function navegar() {
  const [caminho, consulta = ''] = location.hash.split('?');
  const rota = ROTAS[caminho] ?? ROTAS['#/'];
  if (desmontar) desmontar();
  document.title = rota.titulo;
  desmontar = rota.montar(raiz, new URLSearchParams(consulta));
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', navegar);
navegar();
