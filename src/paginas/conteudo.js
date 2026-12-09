/**
 * Textos e listas da página inicial e da página "Sobre".
 *
 * Para ligar um cartão "em breve", basta preencher a `rota` dele.
 */

export const NOME_DO_APP = 'Laboratório de Magnetismo';
export const SUBTITULO = 'Experimentos virtuais para explorar ímãs, correntes e campos magnéticos.';

export const REPOSITORIO = 'https://github.com/ThaisaG/simulador-eletromagnetismo';
export const SITE = 'https://thaisag.github.io/simulador-eletromagnetismo/';

export const RODAPE = 'Projeto de pós-doutorado com apoio da FAPERN – PROFIS/UFERSA · Mossoró/RN';

/** Módulo em destaque. */
export const MODULO_PRINCIPAL = {
  titulo: 'Campo Magnético',
  frase:
    'Monte seus próprios experimentos com ímãs, bússolas, fios e bobinas, meça o campo com o gaussímetro e veja as linhas de campo se formarem.',
  rota: '#/campo-magnetico',
  botao: 'Entrar no laboratório',
};

/** Módulos que ainda não estão prontos. */
export const PROXIMOS_MODULOS = [
  { titulo: 'Campo Elétrico', descricao: 'Cargas elétricas, linhas de campo e força elétrica.', icone: 'campo-eletrico' },
  { titulo: 'Indução Eletromagnética', descricao: 'Ímãs em movimento, bobinas e corrente induzida.', icone: 'inducao' },
];

/** Cada experimento abre direto uma cena do módulo Campo Magnético. */
export const EXPERIMENTOS = [
  {
    titulo: 'Ímãs e bússolas',
    descricao: 'Para onde apontam as bússolas em volta de um ímã?',
    icone: 'imas-bussolas',
    rota: '#/campo-magnetico?cena=imas-bussolas',
  },
  {
    titulo: 'Quebrar o ímã',
    descricao: 'Corte um ímã e descubra: cada pedaço tem polo norte e polo sul.',
    icone: 'quebrar',
    rota: '#/campo-magnetico?cena=quebrar',
  },
  {
    titulo: 'Fio, espira e solenoide',
    descricao: 'O campo magnético criado pela corrente elétrica.',
    icone: 'correntes',
    rota: '#/campo-magnetico?cena=correntes',
  },
  {
    titulo: 'Gaussímetro',
    descricao: 'Meça o campo perto e longe do ímã e faça gráficos.',
    icone: 'gaussimetro',
    rota: '#/campo-magnetico?cena=gaussimetro',
  },
  {
    titulo: 'Campo da Terra',
    descricao: 'Sem ímãs por perto, as bússolas apontam para o norte.',
    icone: 'terra',
    rota: '#/campo-magnetico?cena=terra',
  },
  {
    titulo: 'Materiais no campo magnético',
    descricao: 'Ferro, alumínio, cobre e outros perto de um eletroímã.',
    icone: 'materiais',
    rota: '#/campo-magnetico/materiais',
  },
];

export const APLICACOES = [
  {
    titulo: 'Ressonância magnética',
    descricao: 'Campo forte e ondas de rádio formando imagens do corpo.',
    icone: 'ressonancia',
    rota: '#/campo-magnetico/ressonancia',
  },
  { titulo: 'Motor elétrico', descricao: 'Corrente e ímã fazendo uma bobina girar.', icone: 'motor', rota: null },
  { titulo: 'Eletroímã', descricao: 'Um ímã que liga e desliga com a corrente.', icone: 'eletroima', rota: null },
  { titulo: 'Alto-falante', descricao: 'A corrente que varia faz o cone vibrar e produzir som.', icone: 'alto-falante', rota: null },
  {
    titulo: 'Campo da Terra no Nordeste',
    descricao: 'Intensidade e direção do campo da Terra em Mossoró e na região.',
    icone: 'nordeste',
    rota: null,
  },
];

export const PARA_O_PROFESSOR = [
  {
    titulo: 'Situações prontas',
    descricao: 'Montagens preparadas para abrir em sala de aula com um toque.',
    icone: 'situacoes',
    rota: null,
  },
  {
    titulo: 'Roteiros das atividades',
    descricao: 'Roteiros para os estudantes, com perguntas e sugestões de uso.',
    icone: 'roteiros',
    rota: null,
  },
];

/**
 * Logotipos da página "Sobre". Enquanto `arquivo` for null aparece um espaço
 * reservado. Para usar o logotipo oficial, coloque o arquivo em public/logos/
 * (por exemplo, public/logos/fapern.svg) e escreva aqui 'logos/fapern.svg'.
 */
export const LOGOS = [
  { nome: 'FAPERN', arquivo: null },
  { nome: 'UFERSA', arquivo: null },
];

export const AUTORIA = 'Thaisa Grasielly de Morais Jales';
export const SUPERVISAO = 'Profa. Dra. Erlania Lima de Oliveira';
export const ANO = 2026;
export const DOI = null; // "em breve"

/** Referência no formato ABNT. */
export function textoDaCitacao(doi = DOI) {
  return (
    `JALES, Thaisa Grasielly de Morais. ${NOME_DO_APP}: ${SUBTITULO.replace(/\.$/, '').toLowerCase()}. ` +
    `Mossoró: PROFIS/UFERSA, ${ANO}. Simulador web. Disponível em: ${SITE}. ` +
    `DOI: ${doi ?? 'em breve'}.`
  );
}
