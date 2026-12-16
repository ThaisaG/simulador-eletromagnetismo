/** Textos da cena "Materiais no campo magnético". */

/** Painel "O que está acontecendo?", por tipo de material. */
export const DESCRICOES = {
  ferro: {
    titulo: 'Ferromagnético (ferro, níquel, cobalto)',
    texto:
      'Nesses materiais, os átomos funcionam como pequenos ímãs que, por uma interação entre eles, se alinham uns com os outros em pequenas regiões chamadas domínios magnéticos. Sem campo externo, os domínios apontam em direções diferentes e se cancelam. Quando o material é colocado num campo, os domínios se alinham com ele, e o material se torna um ímã forte, sendo atraído com intensidade. Em alguns materiais, como o aço, os domínios continuam alinhados mesmo depois de retirado o campo: é assim que se fabricam ímãs permanentes. Acima de uma temperatura chamada temperatura de Curie (770 °C para o ferro), a agitação térmica desfaz o alinhamento e o material perde o ferromagnetismo.',
  },
  para: {
    titulo: 'Paramagnético (alumínio, oxigênio líquido)',
    texto:
      'Nesses materiais, os átomos também são pequenos ímãs, mas não interagem entre si o suficiente para se alinharem em domínios. A agitação térmica os mantém apontando em direções aleatórias. Um campo externo consegue alinhar só uma pequena fração deles na sua direção, por isso o material é atraído, mas muito fracamente. Quando o campo é retirado, a agitação térmica desfaz esse alinhamento e o material não fica magnetizado.',
  },
  dia: {
    titulo: 'Diamagnético (cobre, água, bismuto, grafite)',
    texto:
      'Todo material tem diamagnetismo. Quando um campo magnético é aplicado, o movimento dos elétrons nos átomos se altera levemente e cria um pequeno campo no sentido oposto ao aplicado, numa espécie de lei de Lenz em escala atômica. Por isso o material é repelido pelo ímã, embora muito fracamente. Esse efeito só aparece quando o material não tem paramagnetismo nem ferromagnetismo, que são mais fortes e o esconderiam. Com campos muito intensos, até objetos com muita água podem levitar: em 1997, cientistas fizeram um sapo vivo levitar num campo de cerca de 16 T.',
  },
  super: {
    titulo: 'Supercondutor',
    texto:
      'Alguns materiais, quando resfriados abaixo de uma temperatura crítica, conduzem eletricidade sem nenhuma resistência e expulsam completamente o campo magnético do seu interior. É o efeito Meissner, uma espécie de diamagnetismo perfeito. Por isso um supercondutor pode levitar sobre um ímã. Supercondutores são usados nas bobinas dos aparelhos de ressonância magnética e em trens de levitação magnética.',
  },
};

export const AVISO_AMPLIADO =
  'Efeito ampliado para ficar visível: na realidade, é milhares de vezes mais fraco que no ferro.';
export const AVISO_TAMANHO_REAL = 'Efeito em tamanho real: nos materiais paramagnéticos e diamagnéticos, é quase imperceptível.';

export const PERGUNTA =
  'Se aproximarmos um ímã de uma colher de alumínio e de um prego de ferro, por que só o prego parece ser atraído?';
export const RESPOSTA =
  'O alumínio também é atraído, mas o efeito paramagnético é milhares de vezes mais fraco que o ferromagnético do ferro, pequeno demais para ser percebido com um ímã comum.';

export const NOTA_MODELO =
  'Modelo simplificado: cada amostra vira um pequeno ímã induzido pelo campo (m ∝ χ·V·B/μ0), com saturação no ferro.';

/** Sobre os ímãs de neodímio (aparece em "O que está acontecendo?"). */
export const NOTA_NEODIMIO =
  'Os ímãs de neodímio (uma liga de neodímio, ferro e boro) são os ímãs permanentes mais fortes que existem: um bloco pequeno, como o desta cena (3 × 2 × 2 cm), tem cerca de 0,5 T junto à face. São eles que se usam nas demonstrações reais de diamagnetismo: um ímã de neodímio afasta visivelmente uma bolinha de bismuto pendurada, e uma grade deles faz uma placa de grafite pirolítico levitar.';

/** Sobre a memória do aço (o clipe). */
export const NOTA_CLIPE =
  'Teste do clipe: depois de afastar o ímã (ou de desligar o eletroímã), o aço continua magnetizado e segura o clipe; o ferro doce perde quase toda a magnetização e o clipe cai. É por isso que os ímãs permanentes são de aço (ou de ligas especiais), e os núcleos de eletroímãs, de ferro doce.';

/**
 * Mensagem para quando um ferromagnético passa da temperatura de Curie.
 * `nomeNaFrase`: "o ferro", "a magnetita"...
 */
export function mensagemPassouCurie(nomeNaFrase) {
  const atraido = nomeNaFrase.startsWith('a ') ? 'atraída' : 'atraído';
  return `Passou da temperatura de Curie: ${nomeNaFrase} deixou de ser ${atraido} com força`;
}
