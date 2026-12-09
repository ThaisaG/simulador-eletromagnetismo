/**
 * Cenas prontas do módulo Campo Magnético, abertas direto pelos cartões
 * "Experimentos" da página inicial (#/campo-magnetico?cena=...).
 *
 * Cada cena parte do estado inicial do módulo e muda só o que precisa:
 * quais objetos aparecem, onde, o que fica visível e qual objeto começa
 * selecionado. As posições estão em metros, com a origem no centro da tela
 * (a menor dimensão visível tem 30 cm, por isso tudo fica a menos de 11 cm
 * do centro na horizontal, para caber no celular em pé).
 */
import { criarFonte } from './fontes.js';

const bussola = (id, x, y) => ({ id, x, y, angulo: 0, velocidade: 0 });

export const CENAS = {
  'imas-bussolas': {
    titulo: 'Ímãs e bússolas',
    aviso: 'Arraste as bússolas em volta do ímã: a agulha aponta no sentido do campo, do polo norte para o polo sul por fora do ímã.',
    montar(estado, ids) {
      estado.imas = [criarFonte('barra', 0, 0, 0)];
      estado.gaussimetros = [];
      estado.bussolas = [bussola(ids.bussola(), -0.085, -0.055), bussola(ids.bussola(), 0.085, 0.055), bussola(ids.bussola(), 0, 0.075)];
      estado.mostrarGrade = true;
    },
  },
  quebrar: {
    titulo: 'Quebrar o ímã',
    aviso: 'Escolha um corte no painel do ímã. Cada pedaço continua sendo um ímã completo, com polo norte e polo sul.',
    selecionar: { tipo: 'ima', indice: 0 },
    montar(estado) {
      estado.imas = [criarFonte('barra', 0, 0.02, 0)];
      estado.gaussimetros = [];
      estado.verDentro = true;
      estado.mostrarGrade = true;
    },
  },
  correntes: {
    titulo: 'Fio, espira e solenoide',
    aviso: 'Toque em cada fonte para mudar a corrente ou inverter o sentido. As linhas de campo mostram o formato do campo.',
    montar(estado) {
      estado.imas = [
        criarFonte('fio', -0.075, -0.06, 0),
        criarFonte('espira', 0.065, -0.06, 0),
        criarFonte('solenoide', 0, 0.06, 0),
      ];
      estado.gaussimetros = [];
      estado.mostrarGrade = false;
      estado.mostrarLinhas = true;
    },
  },
  gaussimetro: {
    titulo: 'Gaussímetro',
    aviso: 'Arraste a sonda do gaussímetro para perto e para longe do ímã e veja o valor do campo mudar. Abra o gráfico no menu Medir.',
    selecionar: { tipo: 'gaussimetro', indice: 0 },
    montar(estado, ids) {
      estado.imas = [criarFonte('barra', -0.03, 0, 0)];
      estado.gaussimetros = [{ id: ids.gaussimetro(), x: 0.045, y: 0, angulo: -Math.PI / 2, unidade: 'uT', eixos: 'tela' }];
      estado.mostrarGrade = false;
    },
  },
  terra: {
    titulo: 'Campo da Terra',
    aviso: 'Sem ímãs por perto, as bússolas apontam para o norte geográfico: elas seguem o campo magnético da Terra. Adicione um ímã e veja quem "ganha".',
    montar(estado, ids) {
      estado.imas = [];
      estado.gaussimetros = [];
      estado.bussolas = [bussola(ids.bussola(), -0.06, 0), bussola(ids.bussola(), 0.06, 0), bussola(ids.bussola(), 0, 0.07)];
      estado.terra = { ...estado.terra, ligado: true };
      estado.mostrarGrade = true;
    },
  },
};

/** A cena existe? */
export const ehCena = (nome) => Object.hasOwn(CENAS, nome ?? '');

/**
 * Aplica a cena `nome` sobre `estado` (que é alterado) e devolve
 * { aviso, selecao } — o texto de boas-vindas e o objeto que começa
 * selecionado ({ tipo, id } ou null). `ids` cria identificadores novos:
 * { bussola(), gaussimetro() }. Uma cena desconhecida não muda nada.
 */
export function aplicarCena(estado, nome, ids) {
  if (!ehCena(nome)) return { aviso: null, selecao: null };
  const cena = CENAS[nome];
  cena.montar(estado, ids);
  let selecao = null;
  if (cena.selecionar) {
    const lista = cena.selecionar.tipo === 'ima' ? estado.imas : estado.gaussimetros;
    const obj = lista[cena.selecionar.indice];
    if (obj) selecao = { tipo: cena.selecionar.tipo, id: obj.id };
  }
  return { aviso: cena.aviso, selecao };
}
