/**
 * Painel "Como as forças são calculadas?": os textos (abas Básico e
 * Avançado) e, ao vivo, a força de cada outro ímã (e de cada corrente)
 * sobre o ímã selecionado.
 *
 * As contas são as mesmas da interação entre ímãs (interacao.js): a força
 * de cada fonte é calculada sozinha, com calcularForcas, e a soma delas é
 * exatamente a força resultante desenhada pela seta roxa.
 */
import { calcularForcas, centroDeMassa, ehImaMovel } from './interacao.js';
import { campoTotal } from './fisica.js';
import { ehCorrente, montarFontes, nomeDaFonte } from './fontes.js';
import { ehPedaco } from './imas.js';
import { nomeDoPedaco } from './quebrar.js';
import { cite, citadasEm, htmlReferencias } from '../../referencias.js';

/** Nome curto do objeto, numerado quando há outros com o mesmo nome. */
export function nomeDoObjeto(obj, objetos) {
  const base = (o) => (ehPedaco(o) ? nomeDoPedaco(o) : nomeDaFonte(o));
  const nome = base(obj);
  const iguais = objetos.filter((o) => base(o) === nome);
  return iguais.length > 1 ? `${nome} ${iguais.indexOf(obj) + 1}` : nome;
}

/**
 * Forças sobre o ímã `alvo`, fonte por fonte.
 * Devolve { momento, total: { fx, fy, tau }, parcelas: [{ fonte, fx, fy,
 * tau, distancia, atrai }] }, ou null se o alvo não é um ímã que se move.
 * (fx, fy) em N, nos eixos do mundo do simulador (x para a direita, y para
 * baixo); tau em N·m (positivo: sentido horário na tela).
 */
export function forcasSobre(alvo, objetos) {
  if (!alvo || !ehImaMovel(alvo)) return null;
  const c = centroDeMassa(alvo);
  const parcelas = [];
  for (const fonte of objetos) {
    if (fonte === alvo) continue; // o próprio ímã não age sobre si
    let f;
    let centro;
    if (ehImaMovel(fonte)) {
      f = calcularForcas([alvo, fonte]).porIma.get(alvo);
      centro = centroDeMassa(fonte);
    } else if (ehCorrente(fonte.tipo)) {
      const campo = montarFontes([fonte]);
      f = calcularForcas([alvo], (x, y) => campoTotal(campo, x, y)).porIma.get(alvo);
      centro = { x: fonte.x, y: fonte.y };
    } else continue;
    const dx = centro.x - c.x;
    const dy = centro.y - c.y;
    parcelas.push({
      fonte,
      fx: f.fx,
      fy: f.fy,
      tau: f.tau,
      distancia: Math.hypot(dx, dy),
      atrai: f.fx * dx + f.fy * dy > 0, // puxa o ímã para perto da fonte
    });
  }
  const total = parcelas.reduce((t, p) => ({ fx: t.fx + p.fx, fy: t.fy + p.fy, tau: t.tau + p.tau }), {
    fx: 0,
    fy: 0,
    tau: 0,
  });
  return { momento: alvo.momento, total, parcelas };
}

const formatoNewton = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 2 });
const formatoTorque = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 2 });
const formatoCm = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatoMomento = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 3 });
const formatoGraus = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

/** Força em newtons, com 2 algarismos significativos ("0,0012 N"). */
export function textoN(f) {
  const v = Math.abs(f) < 1e-9 ? 0 : f;
  return `${formatoNewton.format(v)} N`;
}

/**
 * Textos para a tabela, já nos eixos da tabela (x para a direita, y para
 * cima) e com o torque positivo no sentido anti-horário.
 */
export function textosDasForcas(dados, objetos) {
  const linha = (p) => ({
    nome: nomeDoObjeto(p.fonte, objetos),
    distancia: `${formatoCm.format(p.distancia * 100)} cm`,
    fx: textoN(p.fx),
    fy: textoN(-p.fy),
    modulo: textoN(Math.hypot(p.fx, p.fy)),
    efeito: Math.hypot(p.fx, p.fy) < 1e-9 ? '—' : p.atrai ? 'atrai' : 'repele',
  });
  const { fx, fy, tau } = dados.total;
  const modulo = Math.hypot(fx, fy);
  const graus = (Math.atan2(-fy, fx) * 180) / Math.PI;
  const torque = -tau; // na tela, y para baixo: o sinal do giro se inverte
  return {
    momento: `${formatoMomento.format(Math.abs(dados.momento))} A·m²`,
    linhas: dados.parcelas.map(linha),
    total: { fx: textoN(fx), fy: textoN(-fy), modulo: textoN(modulo) },
    direcao: modulo < 1e-9 ? null : `${formatoGraus.format(Math.round(graus) + 0)}°`,
    torque:
      Math.abs(torque) < 1e-12
        ? null
        : `${formatoTorque.format(Math.abs(torque))} N·m, no sentido ${torque > 0 ? 'anti-horário' : 'horário'}`,
  };
}

const CORPO_FORCAS_BASICO = `
<p>Cada ímã sente o campo magnético criado pelos outros ímãs e correntes. Esse campo faz duas coisas: gira o ímã até o polo norte dele se alinhar com o campo (<strong>torque</strong>) e o puxa ou empurra (<strong>força</strong>) ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}.</p>
<p>A força depende de como o campo muda de um lugar para outro: num campo igual em todo lugar, o ímã só gira, sem ser puxado ${cite('griffiths2011', 'nussenzveig2015', 'halliday2016')}.</p>
<p>Entre dois ímãs pequenos, a força diminui muito rápido com a distância: dobrando a distância, ela fica cerca de <strong>16 vezes menor</strong> ${cite('yung1998')}.</p>
<p>A <strong>seta roxa</strong> mostra a força magnética total; quando os ímãs estão encostados, a seta continua aparecendo porque eles estão sendo puxados um contra o outro, mas a força de contato (que não é desenhada) os segura no lugar.</p>
`;

const CORPO_FORCAS_AVANCADO = `
<p><strong>1. O mesmo modelo de ímã do campo desenhado.</strong> Um ímã é um conjunto de muitíssimos dipolos atômicos, organizados em regiões chamadas domínios magnéticos, que num ímã apontam quase todos para o mesmo lado: é a magnetização ${cite('griffiths2011', 'halliday2016')}. As forças usam o mesmo modelo de cada ímã que as linhas de campo, as bússolas e o gaussímetro:</p>
<ul>
  <li><strong>ímã em barra</strong>: um prisma magnetizado por igual, que equivale a dois polos espalhados por igual pelas faces das pontas (o polo Norte em toda a face Norte, o polo Sul em toda a face Sul) ${cite('griffiths2011', 'furlani2001')};</li>
  <li><strong>disco</strong>: um dipolo só; <strong>ferradura</strong>: uma cadeia de dipolos de cerca de <strong>1 cm</strong> que acompanha a curva, do polo S ao polo N (somados, equivalem aos dois polos nas pontas).</li>
</ul>
<p><strong>2. Quando um dos ímãs é uma barra.</strong> O outro ímã sente o campo exato da barra, o mesmo que as bússolas mostram (com duas barras, a de número menor faz o campo). Sobre cada dipolo do outro ímã, a força é F = ∇(m·B); se o outro também é uma barra, cada polo dele, espalhado pela face, é representado por 4 pedacinhos ao longo da face (pontos de Gauss ${cite('press2007')}), e sobre cada pedacinho de polo, de intensidade q, a força é ${cite('griffiths2011', 'furlani2001')}:</p>
<p class="formula bloco">F = q · B</p>
<p>(o pedacinho do polo Norte é empurrado no sentido do campo, o do Sul no sentido contrário). Somando tudo, tem-se a força sobre esse ímã; a barra recebe a força oposta (3ª lei).</p>
<p><strong>Entre discos e ferraduras: energia de cada par de dipolos.</strong> Para um dipolo a de um ímã e um dipolo b de outro ímã ${cite('griffiths2011', 'nussenzveig2015')}:</p>
<p class="formula bloco">U = −m<sub>a</sub> · B<sub>b</sub>(r<sub>a</sub>)</p>
<p>em que B<sub>b</sub> é o campo do dipolo b no lugar do dipolo a, com uma <strong>suavização ε</strong>:</p>
<p class="formula bloco">B = (μ0/4π) · [ 3(m·r) r / s⁵ − m / s³ ],  com s² = r² + ε²</p>
<p>(r é o vetor que vai do dipolo b até o ponto; μ0 = 4π × 10⁻⁷ T·m/A). Longe (r muito maior que ε), é a fórmula exata do dipolo. O valor de ε é cerca de metade do tamanho do pedacinho: entre 4 mm e 9 mm, conforme o ímã.</p>
<p class="calculo-eixos">A suavização ε é uma aproximação do modelo: imita o fato de que ímãs reais não são pontos e evita forças infinitas quando eles se encostam. É a mesma técnica (em inglês, <em>softening</em>) usada nas simulações de muitos corpos, como as de aglomerados de estrelas ${cite('aarseth2003')}.</p>
<p><strong>3. Força: F = −∇U</strong> ${cite('griffiths2011', 'nussenzveig2015')}. O gradiente é calculado numericamente, por diferenças centrais ${cite('press2007')}: o simulador move o dipolo um pouquinho (h = 1 µm) para cada lado e vê quanto a energia muda:</p>
<p class="formula bloco">Fx ≈ −[U(x + h) − U(x − h)] / (2h)<br>Fy ≈ −[U(y + h) − U(y − h)] / (2h)</p>
<p>Somando todos os pares de dipolos, tem-se a força de um ímã sobre o outro.</p>
<p><strong>4. Torque: τ = m × B + r × F.</strong> Em cada dipolo ${cite('griffiths2011', 'nussenzveig2015')}, o primeiro termo gira o dipolo para se alinhar com o campo; o segundo aparece porque uma força num dipolo (ou num pedacinho de polo da barra) fora do centro de massa também faz o ímã girar (r vai do centro de massa até o dipolo ou o pedacinho de polo). No plano, só a componente z conta:</p>
<p class="formula bloco">τ = (mx·By − my·Bx) + (rx·Fy − ry·Fx)</p>
<p><strong>5. 3ª lei de Newton.</strong> A força entre dois dipolos nem sempre aponta ao longo da linha que os liga (não é uma força central), mas ainda obedece à 3ª lei ${cite('edwards2017')}. Como a energia depende só da posição de um ímã em relação ao outro, a força de A sobre B é exatamente o oposto da força de B sobre A. O simulador calcula a força uma vez por par e aplica a oposta no outro ímã. Os torques também se equilibram (o momento angular do par se conserva): o torque na barra que faz o campo é τ<sub>B</sub> = −τ<sub>A</sub> − (c<sub>A</sub> − c<sub>B</sub>) × F<sub>A</sub>, em que c é o centro de massa de cada ímã.</p>
<p><strong>6. O próprio ímã não conta.</strong> Só entram pares de ímãs <em>diferentes</em>: um ímã não sofre força nem torque do seu próprio campo.</p>
<p><strong>7. Correntes.</strong> Fios, espiras e solenoides ficam parados; o campo deles (calculado pela lei de Biot–Savart) age sobre os dipolos do ímã do mesmo jeito, F = ∇(m·B) e τ = m × B, e sobre os polos das faces da barra, F = q·B ${cite('griffiths2011', 'nussenzveig2015')}.</p>
<p><strong>8. O campo da Terra é desconsiderado.</strong> Ele é praticamente uniforme (não puxa nem empurra) e fraco: o torque dele num ímã de 1 A·m² é de no máximo cerca de 0,00005 N·m, menor que o atrito da mesa. Por isso ele só age nas bússolas (e no gaussímetro, se você quiser), não no movimento dos ímãs.</p>
<p><strong>Por que 16 vezes?</strong> Entre dois dipolos alinhados (ou dois ímãs pequenos, longe um do outro), a força é</p>
<p class="formula bloco">F = (μ0/4π) · 6 m1 m2 / r⁴</p>
<p>Dobrando r, F fica 2⁴ = 16 vezes menor: o campo cai com r³, e a força depende de quanto o campo muda de um ponto para outro, que cai com r⁴ ${cite('yung1998')}.</p>
<p><strong>O que a seta mostra.</strong> A seta roxa sai do centro de massa do ímã e mostra a força magnética total (a soma da tabela acima); o pequeno arco mostra o torque. A força de contato e o atrito com a mesa não são desenhados.</p>
`;

export const TEXTO_FORCAS_BASICO = `${CORPO_FORCAS_BASICO}${htmlReferencias(citadasEm(CORPO_FORCAS_BASICO))}\n`;
export const TEXTO_FORCAS_AVANCADO = `${CORPO_FORCAS_AVANCADO}${htmlReferencias(citadasEm(CORPO_FORCAS_AVANCADO))}\n`;
