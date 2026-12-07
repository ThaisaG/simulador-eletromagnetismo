/**
 * Texto da janela "Mais informações" (ⓘ) do gaussímetro, em HTML.
 * Os títulos aparecem em negrito.
 */
export const TEXTO_GAUSSIMETRO = `
<h2 id="titulo-info">O que é o gaussímetro?</h2>
<p>É o instrumento que mede a intensidade do campo magnético. Também é chamado de teslâmetro ou magnetômetro. O nome vem do matemático e físico alemão Carl Friedrich Gauss, que estudou o magnetismo da Terra no século XIX.</p>

<h2>Como ele funciona?</h2>
<p>Na ponta da sonda existe um sensor Hall: uma pequena placa por onde passa uma corrente elétrica. Quando há um campo magnético, a força magnética empurra as cargas em movimento para um dos lados da placa. Isso cria uma pequena tensão elétrica entre as laterais, chamada tensão Hall, que é proporcional ao campo. O aparelho mede essa tensão e mostra o valor do campo no visor.</p>

<h2>Atenção à posição da sonda</h2>
<p>O sensor mede a parte do campo que atravessa a placa. Por isso, girar a sonda muda a leitura, mesmo sem mudar de lugar.</p>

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
