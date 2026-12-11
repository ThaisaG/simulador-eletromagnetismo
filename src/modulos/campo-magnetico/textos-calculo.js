/**
 * Textos do painel "Como é calculado?" do gaussímetro (HTML).
 *
 * As fórmulas correspondem ao que o código calcula:
 *  - ímã em barra e ímã em disco: dipolo pontual no centro (fisica.js);
 *  - ímã em ferradura: dois polos, Norte e Sul, nas pontas (imas.js);
 *  - pedaços de ímã quebrado (quebrar.js): barra e metade de disco são
 *    dipolos no centro do pedaço; pedaço de ferradura, polos nas faces;
 *  - fio, espira, solenoide e fio deitado: resultados exatos da lei de
 *    Biot–Savart (biot-savart.js);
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
  <em>No simulador:</em> o ímã em barra e o ímã em disco são tratados como um ímã pontual (dipolo) no centro, então essas duas fórmulas valem a qualquer distância. O ímã em ferradura é tratado como dois polos, Norte e Sul, nas pontas dos braços, e cada polo cria um campo <span class="formula">B = (μ0/4π) · q / r²</span> (q é a "carga magnética" do polo, em A·m). Bem longe, a ferradura também segue as fórmulas acima.<br>
  <em>Ímã quebrado:</em> cada pedaço segue o mesmo modelo, com força proporcional ao seu tamanho. Um pedaço de barra e a metade de um disco são dipolos no centro do pedaço; um pedaço de ferradura tem um polo em cada face das suas pontas (na face do corte, o polo novo).</li>
  <li>Fio reto e longo com corrente: <span class="formula">B = μ0 · i / (2π · d)</span><br>
  (d é a distância até o centro do fio.)</li>
  <li>Fio deitado na mesa, à altura h, logo abaixo dele: <span class="formula">B = μ0 · i / (2π · h)</span><br>
  (Vale quando o fio é bem mais comprido que h e o ponto está longe das pontas. Embaixo do fio, o campo fica no plano da mesa, perpendicular ao fio, e gira as bússolas. Dos lados do fio, o campo também tem uma parte saindo da tela (⊙) de um lado e entrando (⊗) do outro: as linhas de campo "abraçam" o fio. Essa parte é a componente Bz que o gaussímetro mostra.)</li>
  <li>Centro de uma espira circular com N voltas: <span class="formula">B = μ0 · N · i / (2R)</span><br>
  (O simulador calcula o campo da espira em qualquer ponto, não só no centro: veja a aba Avançado.)</li>
  <li>Interior de um solenoide longo: <span class="formula">B = μ0 · N · i / L</span><br>
  (O solenoide do simulador tem L = 10 cm e raio de 2 cm. Ele é calculado como a soma das N voltas, uma a uma. Como não é infinitamente longo, o campo no centro dá cerca de 7% menos do que essa fórmula.)</li>
  <li>Campo da Terra: um valor fixo. A intensidade é escolhida no controle do campo da Terra (Visualizar → Campo da Terra). A direção é sempre para o norte, que fica para cima na tela. Ele só entra na leitura do gaussímetro se a opção Medir → "Incluir o campo da Terra nas medidas" estiver ligada.</li>
</ul>
<p><strong>Limite do modelo:</strong> perto dos polos de um ímã real, o campo não segue exatamente essas fórmulas, porque o ímã tem tamanho e forma. Por isso, medidas reais feitas muito perto do ímã podem diferir da simulação.</p>
`;

const CORPO_AVANCADO = `
<p><strong>Ímã em barra e ímã em disco.</strong> Em qualquer ponto, o campo de um ímã modelado como dipolo magnético de momento m é ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}:</p>
<p class="formula bloco">B = (μ0/4π) · [3(m·r̂)r̂ − m] / r³</p>
<p>em que r é o vetor que vai do centro do ímã até a sonda e r̂ é o vetor unitário nessa direção. Sobre o eixo do ímã, essa expressão se reduz a (μ0/4π)·2m/r³; na perpendicular, a (μ0/4π)·m/r³, no sentido oposto a m.</p>
<p><strong>Ímã em ferradura.</strong> É modelado como dois polos magnéticos pontuais nas pontas dos braços: Norte (+q) e Sul (−q). Cada polo cria</p>
<p class="formula bloco">B = (μ0/4π) · q · r̂ / r²</p>
<p>(saindo do polo Norte e entrando no Sul). Para o campo não ficar concentrado num só ponto, cada polo é dividido em 3 pontos ao longo da face da ponta, 3 mm para dentro do ímã. A distância entre os polos é d = 4 cm, e a "carga" total de cada polo é q = m/d. Longe da ferradura, o par de polos equivale a um dipolo de momento m = q·d.</p>
<p><strong>Ímã quebrado.</strong> O ímã é magnetizado por igual, então um pedaço tem a mesma magnetização e um momento proporcional ao seu volume ${cite('griffiths2011', 'halliday2016')}. Um pedaço de barra é um dipolo no centro dele; a metade de um disco, um dipolo no centro de massa da metade, a 4R/(3π) do centro do disco. Um pedaço de ferradura é magnetizado ao longo da linha central e tem um polo em cada face das pontas: a "carga" do polo é a magnetização vezes a área da face, por isso não depende do comprimento do pedaço (um pedaço com metade da espessura tem q/2). Nas faces de um corte, o polo fica bem na face: dois pedaços encostados têm ali um N e um S no mesmo lugar, que se cancelam, e juntos valem o ímã inteiro.</p>
<p><strong>Fios, espiras e solenoides.</strong> Valem pela lei de Biot–Savart: o condutor é dividido em pequenos pedaços de comprimento dl e somam-se as contribuições de cada um ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}:</p>
<p class="formula bloco">dB = (μ0/4π) · i · (dl × r̂) / r²</p>
<p>O simulador usa o resultado exato dessa soma (a integral), em vez de somar os pedacinhos um a um:</p>
<ul>
  <li>fio reto e longo: B = μ0·i/(2π·d), em círculos em volta do fio (dentro do fio, com a corrente espalhada por igual, B = μ0·i·d/(2π·R²));</li>
  <li>espira: a fórmula exata da integral ao longo do círculo, escrita com as integrais elípticas K e E. Com N voltas, é como uma espira com corrente N·i;</li>
  <li>solenoide: a soma dos campos das N espiras, uma por volta, espalhadas ao longo do comprimento;</li>
  <li>fio deitado (um fio reto de comprimento L, à altura h acima da mesa): a integral de Biot–Savart ao longo do fio dá B = μ0·i/(4π·d)·(sen θ2 − sen θ1), em que d é a distância do ponto da mesa até a reta do fio (d² = h² + s², sendo s a distância medida na mesa) e θ1, θ2 são os ângulos com que se veem as pontas do fio. O vetor B é perpendicular ao fio e a d, por isso tem uma parte no plano da tela (Bx, By, que move as bússolas) e uma parte perpendicular a ela (Bz, positiva saindo da tela). Logo abaixo de um fio longo, d = h e B = μ0·i/(2π·h).</li>
</ul>
<p>Os testes automáticos do simulador conferem esses resultados com a soma direta dos pedacinhos dl.</p>
<p>O campo total é a soma vetorial de todas as fontes (superposição).</p>
<p><strong>Eixos da sonda.</strong> O sensor Hall mede nos eixos da própria sonda: y′ ao longo da haste, para a ponta, e x′ perpendicular a ela, para a direita de quem olha para a ponta. Se a ponta aponta num ângulo φ a partir do eixo x, então <span class="formula">By′ = Bx·cos φ + By·sen φ</span> e <span class="formula">Bx′ = Bx·sen φ − By·cos φ</span>. Com a sonda de pé (φ = 90°), Bx′ = Bx e By′ = By. A intensidade |B| não muda ao girar a sonda. O visor usa esses eixos quando o seletor "Eixos" está em "da sonda"; em "da tela" (o padrão), mostra Bx e By com x para a direita e y para cima, como a tabela.</p>
`;

export const FORMULAS_BASICO = `${CORPO_BASICO}${htmlReferencias(citadasEm(CORPO_BASICO))}\n`;
export const FORMULAS_AVANCADO = `${CORPO_AVANCADO}${htmlReferencias(citadasEm(CORPO_AVANCADO))}\n`;
