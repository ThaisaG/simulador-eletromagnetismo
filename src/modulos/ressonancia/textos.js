/** Textos da cena "Ressonância Magnética" (modo Aula e "Mais informações"). */

export const ETAPAS = [
  {
    titulo: 'Etapa 1 – Prótons são pequenos ímãs',
    texto:
      'O corpo humano tem muita água, e cada molécula de água tem dois átomos de hidrogênio. O núcleo do hidrogênio é um próton, que se comporta como um minúsculo ímã. Sem campo externo, esses pequenos ímãs apontam em direções aleatórias e seus efeitos se cancelam.',
  },
  {
    titulo: 'Etapa 2 – O campo principal (B0)',
    texto:
      'O aparelho cria um campo magnético muito intenso, entre 1,5 e 3 tesla: dezenas de milhares de vezes o campo da Terra. Os prótons tendem a se alinhar a ele e passam a girar como um pião inclinado, num movimento chamado precessão. A frequência desse giro é a frequência de Larmor e depende do campo: 42,58 MHz para cada tesla. Com 1,5 T, dá cerca de 64 MHz; com 3 T, cerca de 128 MHz, uma frequência de ondas de rádio, perto da faixa das rádios FM.',
  },
  {
    titulo: 'Etapa 3 – O pulso de rádio: a ressonância',
    texto:
      'Agora o aparelho emite um pulso de ondas de rádio, que é um campo magnético oscilante. Ele só consegue inclinar os prótons se oscilar exatamente na frequência em que eles giram. Isso é ressonância, como empurrar um balanço no ritmo certo: empurrões no ritmo errado não fazem o balanço subir.',
  },
  {
    titulo: 'Etapa 4 – O sinal: os prótons voltam',
    texto:
      'Quando o pulso para, os prótons voltam lentamente à posição anterior. Enquanto giram, seu campo magnético variável induz uma corrente elétrica numa bobina receptora: é a lei de Faraday. Prótons em tecidos diferentes, como gordura, músculo ou líquido, voltam em tempos diferentes. Essa diferença é o que dá contraste à imagem.',
  },
  {
    titulo: 'Etapa 5 – O gradiente: de onde vem o sinal?',
    texto:
      'Para formar a imagem, o aparelho precisa saber de onde vem cada sinal. Para isso, liga bobinas extras que fazem o campo variar de um ponto para outro: o gradiente. Como a frequência depende do campo, cada região passa a girar numa frequência diferente. Escolhendo a frequência do pulso, o aparelho seleciona qual fatia do corpo vai responder. O barulho alto do exame vem dessas bobinas sendo ligadas e desligadas rapidamente.',
  },
];

/** Texto do botão "Mais informações" da cena, em HTML. */
export const TEXTO_INFO = `
<h2 id="titulo-info">Por que não se pode entrar com metal?</h2>
<p>O campo do aparelho é tão intenso que atrai com força objetos de ferro, como chaves, tesouras ou cilindros de oxigênio, que podem se tornar projéteis. Por isso há tanto cuidado na entrada da sala de exame. A ressonância magnética não usa radiação ionizante, como o raio X: ela usa campos magnéticos e ondas de rádio.</p>
`;

export const NOTA_REALIDADE = 'Na realidade, os prótons giram milhões de vezes por segundo.';
export const NOTA_MODELO = 'Modelo simplificado: a descrição completa envolve física quântica.';
