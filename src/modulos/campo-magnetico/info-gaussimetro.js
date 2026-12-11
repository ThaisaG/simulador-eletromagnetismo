/**
 * Texto da janela "Mais informações" (ⓘ) do gaussímetro, em HTML.
 * Os títulos aparecem em negrito.
 */
import { cite, citadasEm, htmlReferencias } from '../../referencias.js';

const CORPO = `
<h2 id="titulo-info">O que é o gaussímetro?</h2>
<p>É o instrumento que mede a intensidade do campo magnético. Também é chamado de teslâmetro ou magnetômetro. O nome vem do matemático e físico alemão Carl Friedrich Gauss, que estudou o magnetismo da Terra no século XIX.</p>

<h2>Como ele funciona?</h2>
<p>Na ponta da sonda existe um sensor Hall: uma pequena placa por onde passa uma corrente elétrica. Quando há um campo magnético, a força magnética empurra as cargas em movimento para um dos lados da placa. Isso cria uma pequena tensão elétrica entre as laterais, chamada tensão Hall, que é proporcional ao campo. O aparelho mede essa tensão e mostra o valor do campo no visor ${cite('halliday2016')}.</p>

<h2>Dá para medir com o celular?</h2>
<p>Sim. Quase todo celular tem um sensor de campo magnético (o magnetômetro, usado pela bússola do aparelho). Com um aplicativo que mostra a leitura desse sensor, dá para medir o campo de um ímã pequeno a várias distâncias e ver como ele diminui rápido ao se afastar, como no simulador ${cite('arribas2015')}.</p>

<h2>Atenção à posição da sonda</h2>
<p>O sensor mede a parte do campo que atravessa a placa. Por isso, girar a sonda muda a leitura, mesmo sem mudar de lugar.</p>

<h2>Eixos do visor: da tela ou da sonda</h2>
<p>Um sensor real mede o campo em relação à sua própria orientação: ele não sabe onde fica a "direita" ou o "para cima" da sala, só para onde ele mesmo está virado. Por isso, girar a sonda muda Bx e By, mas não muda |B|: o campo no ponto é o mesmo, só está sendo descrito em outros eixos.</p>
<ul>
  <li><strong>Eixos da tela</strong> (padrão): x para a direita e y para cima, como nos livros. Girar a sonda não muda nada no visor.</li>
  <li><strong>Eixos da sonda</strong>: como num aparelho de verdade, y aponta ao longo da haste, para a ponta, e x é perpendicular a ela. Girando a sonda, Bx e By mudam, mas |B| = √(Bx² + By²) continua igual.</li>
</ul>
<p>Os pequenos eixos x e y desenhados embaixo do visor mostram qual convenção está em uso. Toque nessa faixa, ou use o seletor "Eixos" no painel do gaussímetro, para trocar.</p>

<h2>Unidades</h2>
<p>No Sistema Internacional, o campo magnético é medido em tesla (T). Também se usa o gauss (G): <span class="sem-quebra">1 T = 10 000 G</span>, e <span class="sem-quebra">1 G = 100 µT</span>.</p>

<h2>Valores aproximados para comparar</h2>
<ul>
  <li>Campo da Terra: entre 25 e 65 µT (0,25 a 0,65 G), dependendo do lugar. Em Mossoró, fica perto do menor valor.</li>
  <li>Ímã de geladeira: cerca de 5 mT (50 G).</li>
  <li>Ímã de neodímio, na superfície: pode chegar a cerca de 1 T.</li>
  <li>Aparelho de ressonância magnética: de 1,5 a 3 T.</li>
</ul>
`;

export const TEXTO_GAUSSIMETRO = `${CORPO}${htmlReferencias(citadasEm(CORPO), { titulo: 'h2' })}\n`;
