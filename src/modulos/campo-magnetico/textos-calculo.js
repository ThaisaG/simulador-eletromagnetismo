/**
 * Textos do painel "Como é calculado?" do gaussímetro (HTML).
 *
 * As fórmulas correspondem ao que o código calcula:
 *  - ímã em barra: prisma uniformemente magnetizado, com os polos N e S
 *    espalhados pelas faces das pontas (somarPrisma, em fisica.js);
 *  - ímã em disco: dipolo pontual no centro (fisica.js);
 *  - ímã em ferradura: dois polos, Norte e Sul, nas pontas (imas.js);
 *  - pedaços de ímã quebrado (quebrar.js): pedaço de barra, um prisma com
 *    as medidas do pedaço; metade de disco, dipolo no centro de massa;
 *    pedaço de ferradura, polos nas faces;
 *  - fio, espira e solenoide: resultados exatos da lei de Biot–Savart
 *    (biot-savart.js);
 *  - Terra: campo uniforme, para o norte (para cima na tela).
 */

import { cite, citadasEm, htmlReferencias } from '../../referencias.js';

export const EIXOS =
  'Eixos da tabela: <strong>x para a direita</strong> e <strong>y para cima</strong> (eixos da tela). Os ângulos são medidos a partir do eixo x, no sentido anti-horário.';

const CORPO_BASICO = `
<p>O gaussímetro mede o campo magnético na ponta da sonda. Cada fonte (ímã, fio, espira, a Terra) cria seu próprio campo nesse ponto. O campo total é a soma de todos eles, como vetores: esse é o princípio da superposição ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}.</p>
<p>Por isso o simulador calcula o campo de cada fonte separadamente, decompõe cada um em duas componentes, Bx (horizontal, positivo para a direita) e By (vertical, positivo para cima), soma as componentes e depois calcula a intensidade: <span class="formula">|B| = √(Bx² + By²)</span>.</p>
<p>Fórmulas usadas para cada fonte (<span class="sem-quebra">μ0 = 4π × 10⁻⁷ T·m/A</span>), que estão nos livros de física ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}:</p>
<ul>
  <li>Ímã, bem longe dele, sobre o eixo que passa pelos polos: <span class="formula">B = (μ0/4π) · 2m / r³</span></li>
  <li>Ímã, bem longe dele, na direção perpendicular a esse eixo, passando pelo centro: <span class="formula">B = (μ0/4π) · m / r³</span><br>
  (m é a força do ímã, o momento magnético, em A·m², e r é a distância até o centro do ímã. Repare: o campo cai muito rápido. Dobrando a distância, ele fica 8 vezes menor.)<br>
  <em>No simulador:</em> o ímã em disco é tratado como um ímã pontual (dipolo) no centro, então essas duas fórmulas valem para ele a qualquer distância. O <strong>ímã em barra</strong> tem o tamanho de verdade (8 cm × 2 cm × 1 cm): o campo sai de toda a face do polo Norte e volta por toda a face do polo Sul. Bem longe, ele segue as fórmulas acima; perto dos polos, o campo é bem mais forte do que elas dão (a 1 cm do polo, cerca de 5 vezes mais). O ímã em ferradura é tratado como dois polos, Norte e Sul, nas pontas dos braços, e cada polo cria um campo <span class="formula">B = (μ0/4π) · q / r²</span> (q é a intensidade do polo, em A·m). Bem longe, a ferradura também segue as fórmulas acima.<br>
  <em>Ímã quebrado:</em> cada pedaço segue o mesmo modelo, com força proporcional ao seu tamanho. Um pedaço de barra é uma barra menor, com as medidas do pedaço; a metade de um disco é um dipolo no centro dela; um pedaço de ferradura tem um polo em cada face das suas pontas (na face do corte, o polo novo).<br>
  O mesmo modelo de cada ímã é usado nas linhas de campo, nas bússolas, no gaussímetro e nas forças entre os ímãs.</li>
  <li>Fio reto e longo com corrente: <span class="formula">B = μ0 · i / (2π · d)</span><br>
  (d é a distância até o centro do fio.)</li>
  <li>Centro de uma espira circular com N voltas: <span class="formula">B = μ0 · N · i / (2R)</span><br>
  (O simulador calcula o campo da espira em qualquer ponto, não só no centro: veja a aba Avançado.)</li>
  <li>Interior de um solenoide longo: <span class="formula">B = μ0 · N · i / L</span><br>
  (O solenoide do simulador tem L = 10 cm e raio de 2 cm. Ele é calculado como a soma das N voltas, uma a uma. Como não é infinitamente longo, o campo no centro dá cerca de 7% menos do que essa fórmula.)</li>
  <li>Campo da Terra: um valor fixo. A intensidade é escolhida no controle do campo da Terra (Visualizar → Campo da Terra). A direção é sempre para o norte, que fica para cima na tela. Ele só entra na leitura do gaussímetro se a opção Medir → "Incluir o campo da Terra nas medidas" estiver ligada.</li>
</ul>
<p><strong>Limite do modelo:</strong> perto dos polos de um ímã real, o campo não segue as fórmulas do dipolo, porque o ímã tem tamanho e forma. O ímã em barra do simulador leva isso em conta, mas supõe que ele é magnetizado por igual (como um ímã ideal) e mede o campo na altura do meio do ímã. Ímãs reais têm outras medidas e outra magnetização, e o disco e a ferradura são modelos mais simples; por isso, medidas reais feitas muito perto do ímã podem diferir da simulação.</p>
`;

const CORPO_AVANCADO = `
<p><strong>Ímã em disco (e qualquer ímã visto de longe).</strong> Em qualquer ponto, o campo de um ímã modelado como dipolo magnético de momento m é ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}:</p>
<p class="formula bloco">B = (μ0/4π) · [3(m·r̂)r̂ − m] / r³</p>
<p>em que r é o vetor que vai do centro do ímã até a sonda e r̂ é o vetor unitário nessa direção. Sobre o eixo do ímã, essa expressão se reduz a (μ0/4π)·2m/r³; na perpendicular, a (μ0/4π)·m/r³, no sentido oposto a m. É a curva teórica (tracejada) do gráfico B × distância.</p>
<p><strong>Ímã em barra: um ímã de tamanho finito.</strong> A barra (8 cm de comprimento, 2 cm de largura e 1 cm de altura) é um prisma <strong>magnetizado por igual</strong>, com magnetização M = m/V (V é o volume). Uma magnetização uniforme equivale a dois polos espalhados por igual pelas faces das pontas: o polo Norte ocupa toda a face Norte, com intensidade M por unidade de área, e o polo Sul toda a face Sul, com −M; nas faces laterais não há polo, porque M é paralelo a elas ${cite('griffiths2011', 'furlani2001')}. O campo de cada face é a soma do campo B = (μ0/4π)·q·r̂/r² de cada pedacinho de polo dela (q é a intensidade do pedacinho, em A·m); essa soma (uma integral sobre o retângulo da face) tem resultado exato, que o simulador usa. Sobre o eixo, a uma distância z da face do polo, ele dá ${cite('furlani2001')}:</p>
<p class="formula bloco">B = (Br/π) · [ atan( ab / (z·√(a² + b² + z²)) ) − atan( ab / ((z + L)·√(a² + b² + (z + L)²)) ) ]</p>
<p>em que 2a × 2b é a seção (2 cm × 1 cm), L = 8 cm é o comprimento e Br = μ0·M. Bem longe (z muito maior que o ímã), essa fórmula vira a do dipolo, (μ0/4π)·2m/r³; perto do polo, o campo é muito maior que o do dipolo (cerca de 5 vezes a 1 cm do polo) e, junto da face, tende a um valor finito, perto de Br/2. Dentro do ímã soma-se μ0·M (B = μ0·(H + M)), e as linhas de B continuam por dentro, do polo Sul para o polo Norte. O simulador calcula o campo no plano do meio da altura do ímã, onde ficaria a sonda. Os testes automáticos conferem o resultado com essa fórmula do eixo e, fora do eixo, com a soma de milhares de dipolos pequenos espalhados pelo volume. Longe das faces (a mais de 12 cm de cada uma), a integral é calculada com 4 pontos de Gauss por face, o que dá o mesmo valor (diferença menor que 0,005%) com menos contas ${cite('press2007')}.</p>
<p><strong>Por que não uma fileira de dipolos?</strong> Dividir a barra em pequenos dipolos ao longo do eixo daria, somados, quase o mesmo que um polo pontual no centro de cada face. Perto da face (a menos de 1 ou 2 cm), um polo pontual exagera muito o campo, porque o polo de verdade está espalhado por uma face de 2 cm × 1 cm. Os polos espalhados pelas faces são o resultado exato para um ímã magnetizado por igual.</p>
<p><strong>Ímã em ferradura.</strong> É modelado como dois polos magnéticos pontuais nas pontas dos braços: Norte (+q) e Sul (−q). Cada polo cria</p>
<p class="formula bloco">B = (μ0/4π) · q · r̂ / r²</p>
<p>(saindo do polo Norte e entrando no Sul). Para o campo não ficar concentrado num só ponto, cada polo é dividido em 3 pontos ao longo da face da ponta, 3 mm para dentro do ímã. A distância entre os polos é d = 4 cm, e a intensidade total de cada polo é q = m/d. Longe da ferradura, o par de polos equivale a um dipolo de momento m = q·d.</p>
<p><strong>Ímã quebrado.</strong> O ímã é magnetizado por igual, então um pedaço tem a mesma magnetização e um momento proporcional ao seu volume ${cite('griffiths2011', 'halliday2016')}. Um pedaço de barra é um prisma menor, com a mesma magnetização M: o corte atravessando os polos cria duas faces novas, uma Norte e uma Sul, frente a frente, que juntas se cancelam (os dois pedaços encostados valem a barra inteira); a metade de um disco, um dipolo no centro de massa da metade, a 4R/(3π) do centro do disco. Um pedaço de ferradura é magnetizado ao longo da linha central e tem um polo em cada face das pontas: a intensidade do polo é a magnetização vezes a área da face, por isso não depende do comprimento do pedaço (um pedaço com metade da espessura tem q/2). Nas faces de um corte, o polo fica bem na face: dois pedaços encostados têm ali um N e um S no mesmo lugar, que se cancelam, e juntos valem o ímã inteiro.</p>
<p><strong>Fios, espiras e solenoides.</strong> Valem pela lei de Biot–Savart: o condutor é dividido em pequenos pedaços de comprimento dl e somam-se as contribuições de cada um ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}:</p>
<p class="formula bloco">dB = (μ0/4π) · i · (dl × r̂) / r²</p>
<p>O simulador usa o resultado exato dessa soma (a integral), em vez de somar os pedacinhos um a um:</p>
<ul>
  <li>fio reto e longo: B = μ0·i/(2π·d), em círculos em volta do fio (dentro do fio, com a corrente espalhada por igual, B = μ0·i·d/(2π·R²));</li>
  <li>espira: a fórmula exata da integral ao longo do círculo, escrita com as integrais elípticas K e E. Com N voltas, é como uma espira com corrente N·i;</li>
  <li>solenoide: a soma dos campos das N espiras, uma por volta, espalhadas ao longo do comprimento.</li>
</ul>
<p>Os testes automáticos do simulador conferem esses resultados com a soma direta dos pedacinhos dl.</p>
<p>O campo total é a soma vetorial de todas as fontes (superposição).</p>
<p><strong>Eixos da sonda.</strong> O sensor Hall mede nos eixos da própria sonda: y′ ao longo da haste, para a ponta, e x′ perpendicular a ela, para a direita de quem olha para a ponta. Se a ponta aponta num ângulo φ a partir do eixo x, então <span class="formula">By′ = Bx·cos φ + By·sen φ</span> e <span class="formula">Bx′ = Bx·sen φ − By·cos φ</span>. Com a sonda de pé (φ = 90°), Bx′ = Bx e By′ = By. A intensidade |B| não muda ao girar a sonda. O visor usa esses eixos quando o seletor "Eixos" está em "da sonda"; em "da tela" (o padrão), mostra Bx e By com x para a direita e y para cima, como a tabela.</p>
`;

export const FORMULAS_BASICO = `${CORPO_BASICO}${htmlReferencias(citadasEm(CORPO_BASICO))}\n`;
export const FORMULAS_AVANCADO = `${CORPO_AVANCADO}${htmlReferencias(citadasEm(CORPO_AVANCADO))}\n`;
