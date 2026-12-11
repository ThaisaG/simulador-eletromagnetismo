/**
 * Módulo Campo Magnético: vários ímãs (barra, ferradura e disco) e fontes
 * de corrente (fio, espira e solenoide) que podem ser arrastados, girados e
 * ajustados; grade de bússolas; bússolas avulsas; linhas de campo; campo da
 * Terra; régua em centímetros; e gaussímetros virtuais (mostrador digital
 * ligado por um fio a uma sonda com sensor Hall na ponta) que medem o campo,
 * com gráficos B × tempo e B × distância e arquivos CSV (inclusive do
 * phyphox).
 *
 * O desenho só acontece quando algo muda (não há animação contínua), para
 * economizar bateria em celulares simples.
 */
import { campoTerra, campoTotal, modulo } from './fisica.js';
import { TIPOS, contornoLocal, ehPedaco } from './imas.js';
import {
  CORTES,
  TEXTO_DOMINIOS,
  cortesDoIma,
  nomeDoPedaco,
  pedacosDoGrupo,
  podeCortar,
  posicoesParaJuntar,
  quebrar,
  separarComFolga,
  unirPedacos,
} from './quebrar.js';
import {
  CORRENTE,
  ESPIRA,
  FIO,
  FIO_DEITADO,
  SOLENOIDE,
  TIPOS_CORRENTE,
  voltasPorMetro,
} from './correntes.js';
import {
  alcanceDaFonte,
  criarFonte,
  dentroDaFonte,
  ehCorrente,
  montarFontes,
  nomeDaFonte,
  novoIdDeFonte,
  podeGirar,
  raioDaFonte,
  sobreAFonte,
} from './fontes.js';
import { calcularLinhas } from './linhas.js';
import {
  PERGUNTA_INTERACAO,
  RESPOSTA_INTERACAO,
  calcularForcas,
  centroDeMassa,
  contatosEntre,
  ehImaMovel,
  mensagemDoPar,
  passoMesa,
} from './interacao.js';
import { emRepouso, passoAgulha, precisaAvisoSemTerra } from './agulha.js';
import { comprimentoRegua } from './regua.js';
import { EIXOS_VISOR, UNIDADES, formatarCampo, lerCsv, medirAoLongoDaLinha } from './medidas.js';
import { criarPainelGrafico } from './painel-grafico.js';
import {
  COMPRIMENTO_SONDA,
  CORES,
  MOSTRADOR_PX,
  SONDA_PX,
  REGUA_PX,
  desenharAlca,
  desenharAlfinete,
  desenharAvisoBussola,
  desenharForcaIma,
  desenharBussola,
  desenharBussolaAvulsa,
  desenharFioSonda,
  desenharCampoZ,
  desenharCorrente,
  desenharFioDeitado,
  desenharIconeDoCorte,
  desenharLegendaCampoZ,
  desenharIma,
  desenharLinhaDoCorte,
  desenharLinhaMedida,
  desenharLinhas,
  desenharMostrador,
  desenharNorte,
  desenharRegua,
  desenharSonda,
  desenharVetoresSonda,
  partesDoMostrador,
  tamanhoDoMostrador,
} from './desenho.js';
import { COR_TOTAL, medirNaSonda, separarFontes, textosDoCalculo } from './calculo.js';
import { EIXOS, FORMULAS_AVANCADO, FORMULAS_BASICO } from './textos-calculo.js';
import { TEXTO_GAUSSIMETRO } from './info-gaussimetro.js';
import { TEXTO_FORCAS_AVANCADO, TEXTO_FORCAS_BASICO, forcasSobre, nomeDoObjeto, textosDasForcas } from './forcas-explicadas.js';
import { aoCarregarFontes } from '../../fontes.js';
import { criarRitmo, diferencaDeAngulo, ehCelular, ehDeitado, geometriaDosDedos, limitarCentro, zoomDaPinca } from '../../tela.js';

/** Largura (em metros) da menor dimensão visível da tela. */
const LARGURA_VISIVEL = 0.3;
/** Distância entre bússolas, em pixels de tela (no celular, menos bússolas e maiores). */
const ESPACO_BUSSOLAS = 46;
const ESPACO_BUSSOLAS_CELULAR = 62;
/** Zoom máximo da pinça (no celular). */
const ZOOM_MAXIMO = 4;
/** Densidade das linhas de campo no celular (menos linhas, mais rápido). */
const DENSIDADE_LINHAS_CELULAR = 0.6;
/** Número máximo de ímãs e fontes de corrente, juntos
 *  (para não pesar em celulares simples). */
export const MAX_IMAS = 6;
/** Número máximo de bússolas avulsas. */
export const MAX_BUSSOLAS = 5;
/** Número máximo de gaussímetros. */
export const MAX_GAUSSIMETROS = 4;
/** Raio (px) da bússola avulsa, maior que as da grade. */
const RAIO_BUSSOLA = 30;
/** Raio (px) da bússola grande do experimento de Oersted. */
const RAIO_BUSSOLA_GRANDE = 60;
const raioBussola = (b) => (b.grande ? RAIO_BUSSOLA_GRANDE : RAIO_BUSSOLA);
/** Campo perpendicular à tela abaixo deste valor (T) não ganha símbolo ⊙/⊗. */
const CAMPO_Z_MINIMO = 0.2e-6;
/** Texto do experimento de Oersted. */
export const TEXTO_OERSTED =
  'Em 1820, Hans Christian Ørsted observou que a agulha de uma bússola se desviava quando passava corrente por um fio próximo. Foi a primeira prova de que a corrente elétrica cria campo magnético.';
/** Campo abaixo deste valor (T) é considerado zero nas bússolas. */
const CAMPO_DESPREZIVEL = 1e-10;
/** Se o cálculo das linhas demorar mais que isto (ms), elas só são
 *  recalculadas ao soltar o ímã, e não durante o arrasto. */
const TEMPO_MAX_LINHAS = 40;
const formatoInteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const formatoForca = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatoMomento = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 3 });
/** Duração (s) das animações de quebrar (afastar) e de juntar os pedaços. */
const DURACAO_AFASTAR = 0.45;
const DURACAO_JUNTAR = 0.8;
const MEDIDAS_CORRENTES = { FIO, ESPIRA, SOLENOIDE };
/** Força (N) a partir da qual um par de ímãs ganha a mensagem "se atraem"/"se repelem". */
const FORCA_DO_AVISO = 0.005;
/** Texto da janela "Pergunta para pensar". */
const TEXTO_PERGUNTA = `
<h2 id="titulo-info">Pergunta para pensar</h2>
<p>${PERGUNTA_INTERACAO}</p>
<p>Experimente: com a interação ligada, arraste um ímã para perto de outro, com o polo norte virado para o polo norte do outro, e solte. Use a <strong>câmera lenta</strong> para ver melhor.</p>
<details class="resposta">
  <summary>Ver a resposta</summary>
  <p>${RESPOSTA_INTERACAO}</p>
</details>
<h3>Como o simulador calcula</h3>
<p>Os ímãs estão sobre uma mesa lisa, vista de cima. Cada ímã sente o campo de todas as outras fontes (outros ímãs, pedaços, fios, espiras e solenoides):</p>
<ul>
  <li><strong>torque</strong> τ = m × B: o ímã gira para alinhar o polo norte com o campo;</li>
  <li><strong>força</strong> F = ∇(m · B), calculada numericamente: polos opostos se atraem, polos iguais se repelem;</li>
  <li>a força de A sobre B é igual e oposta à de B sobre A (3ª lei de Newton).</li>
</ul>
<p>Para o cálculo da força, cada ímã é dividido em pequenos ímãs de cerca de 1 cm. Bem perto, a fórmula do dipolo cresceria sem limite; por isso o campo de cada pedacinho é "suavizado" a menos de meio centímetro. Os ímãs têm massa, a mesa tem um pouco de atrito, e eles não se atravessam: quando se tocam, ficam encostados.</p>
<p>O campo da Terra é fraco demais para mover um ímã sobre a mesa, então ele não entra nesse cálculo (as bússolas continuam sentindo a Terra).</p>
<p>As setas roxas mostram a força magnética sobre cada ímã, em newtons, e o pequeno arco mostra para que lado o torque tende a girá-lo.</p>
`;

const ICONES = {
  barra: '<span class="icone-ima barra" aria-hidden="true"></span>',
  ferradura: '<span class="icone-ima ferradura" aria-hidden="true"></span>',
  disco: '<span class="icone-ima disco" aria-hidden="true"></span>',
  fio: '<span class="icone-corrente fio" aria-hidden="true"></span>',
  espira: '<span class="icone-corrente espira" aria-hidden="true"></span>',
  solenoide: '<span class="icone-corrente solenoide" aria-hidden="true"></span>',
  fioDeitado: '<span class="icone-corrente fio-deitado" aria-hidden="true"></span>',
  bussola: '<span class="icone-bussola" aria-hidden="true"></span>',
  gaussimetro: '<span class="icone-gaussimetro" aria-hidden="true"></span>',
  materiais: '<span class="icone-materiais" aria-hidden="true"><span></span><span></span><span></span></span>',
};

/** Itens do menu Adicionar. */
const ITENS_ADICIONAR = [
  ...Object.entries(TIPOS).map(([tipo, t]) => ({ acao: 'adicionar', tipo, nome: t.nome, rotulo: t.nomeCompleto })),
  ...Object.entries(TIPOS_CORRENTE).map(([tipo, t]) => ({
    acao: 'adicionar',
    tipo,
    nome: t.nome,
    rotulo: t.nomeCompleto,
  })),
  { acao: 'adicionar-bussola', tipo: 'bussola', nome: 'Bússola', rotulo: 'Bússola' },
  { acao: 'adicionar-gaussimetro', tipo: 'gaussimetro', nome: 'Gaussímetro', rotulo: 'Gaussímetro' },
  // abre a cena "Materiais no campo magnético"
  { acao: 'abrir-materiais', tipo: 'materiais', nome: 'Materiais', rotulo: 'Materiais (abre a cena Materiais no campo magnético)' },
];

/**
 * Botão só de ícone do painel do objeto: o nome aparece como dica (mouse,
 * foco ou toque longo) e vai no aria-label para os leitores de tela.
 */
const botaoIcone = (para, acao, icone, nome, liga = false) =>
  `<button type="button" class="botao-painel" data-para="${para}" data-acao="${acao}"${liga ? ' aria-pressed="false"' : ''} aria-label="${nome}" data-dica="${nome}"><span aria-hidden="true">${icone}</span></button>`;

/** Botão de ligar/desligar dentro de um menu (aparece com uma caixinha ✓). */
const opcao = (acao, texto) =>
  `<button type="button" class="opcao-menu" data-acao="${acao}" aria-pressed="false"><span class="caixinha" aria-hidden="true"></span>${texto}</button>`;

/** Guarda uma preferência pequena no aparelho (sem falhar se não der). */
function guardarLocal(chave, valor) {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    // sem armazenamento
  }
}

function lerLocal(chave) {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

export function montarCampoMagnetico(raiz) {
  raiz.innerHTML = `
    <section class="simulacao" aria-labelledby="titulo-sim">
      <header class="barra-topo">
        <a class="voltar" href="#/">← Início</a>
        <h1 id="titulo-sim">Campo Magnético</h1>
        <div class="menu menu-topo">
          <button type="button" class="botao pequeno secundario" data-menu="aplicacoes" aria-expanded="false" aria-controls="menu-aplicacoes">Aplicações <span aria-hidden="true">▾</span></button>
          <div class="menu-painel menu-abaixo" id="menu-aplicacoes" hidden>
            <a class="item-menu" href="#/campo-magnetico/ressonancia">🧲 Ressonância Magnética</a>
            <a class="item-menu" href="#/campo-magnetico/materiais">🧪 Materiais no campo magnético</a>
            <button type="button" class="item-menu" data-acao="oersted">🧭 Experimento de Oersted</button>
          </div>
        </div>
      </header>
      <p class="dica">
        <span class="so-computador">Toque num objeto para ver os controles e arraste para mover. A
        <strong>bolinha</strong> gira; o <strong>gaussímetro</strong> mede o campo na ponta da sonda.</span>
        <span class="so-celular">Toque num objeto para ver os controles; arraste para mover. Dois dedos: <strong>pinça</strong> dá zoom; <strong>girar</strong> sobre um ímã o gira.</span>
        <button type="button" class="fechar fechar-dica" data-acao="fechar-dica" aria-label="Fechar a dica">✕</button>
      </p>
      <div class="area-canvas">
        <canvas class="canvas-principal" tabindex="0"
          aria-label="Área da simulação com ímãs, correntes, bússolas e gaussímetros que medem o campo magnético. Com o teclado: setas movem o objeto selecionado, Q e E giram, Delete remove."></canvas>
        <button type="button" class="botao-zoom" data-acao="zoom-normal" hidden aria-label="Tirar o zoom (voltar ao tamanho normal)" title="Tirar o zoom">⤢ 1×</button>
        <div class="barra-mesa" role="group" aria-label="Interação entre ímãs">
          <button type="button" class="botao pequeno" data-acao="interacao" aria-pressed="true" title="Os ímãs se empurram, se puxam e giram uns aos outros, como sobre uma mesa lisa">🧲<span class="longo"> Interação entre ímãs:</span> <span data-saida="interacao">ligada</span></button>
          <button type="button" class="botao pequeno secundario" data-acao="pausar" aria-pressed="false"><span data-saida="pausar">⏸<span class="longo"> Pausar</span></span></button>
          <button type="button" class="botao pequeno secundario" data-acao="camara-lenta" aria-pressed="false" aria-label="Câmera lenta">🐢<span class="longo"> Câmera lenta</span></button>
          <button type="button" class="botao pequeno secundario" data-acao="forcas" aria-pressed="true" aria-label="Setas de força">➚<span class="longo"> Forças</span></button>
          <button type="button" class="botao pequeno secundario" data-acao="info-forcas" aria-expanded="false" aria-controls="painel-forcas" aria-label="Como as forças são calculadas?" title="Como as forças são calculadas?">ⓘ<span class="muito-longo"> Como as forças são calculadas?</span></button>
          <button type="button" class="botao pequeno secundario" data-acao="pergunta" aria-label="Pergunta para pensar">❓</button>
        </div>
        <div class="painel-ima" hidden role="group" aria-labelledby="nome-ima">
          <div class="painel-topo">
            <span class="pegador" aria-hidden="true">⠿</span>
            <strong id="nome-ima">Ímã</strong>
            <button type="button" class="botao-painel sem-borda recolher" data-acao="recolher-painel" aria-expanded="true" aria-label="Recolher os controles" data-dica="Recolher os controles">▾</button>
            <button type="button" class="botao-painel sem-borda" data-acao="desselecionar" aria-label="Fechar os controles" data-dica="Fechar (Esc)">✕</button>
          </div>
          <div class="painel-corpo">
            <div class="painel-icones" role="toolbar" aria-label="Ações do objeto selecionado">
              ${botaoIcone('girar', 'girar-esq', '↺', 'Girar para a esquerda (Q)')}
              ${botaoIcone('girar', 'girar-dir', '↻', 'Girar para a direita (E)')}
              ${botaoIcone('corrente', 'inverter', '⇄', 'Inverter o sentido da corrente')}
              <span class="grupo-icones" data-para="quebrar" role="group" aria-label="Quebrar o ímã">
                ${Object.entries(CORTES)
                  .map(([corte, c]) => `<button type="button" class="botao-painel botao-corte" data-acao="quebrar" data-corte="${corte}" aria-label="${c.rotulo}" data-dica="${c.rotulo}"><canvas class="icone-corte" aria-hidden="true"></canvas></button>`)
                  .join('')}
              </span>
              ${botaoIcone('quebrar', 'fixar', '📌', 'Fixar: segura o ímã no lugar enquanto os outros se movem', true)}
              ${botaoIcone('juntar', 'juntar', '🧲', 'Juntar os pedaços')}
              ${botaoIcone('quebrar', 'ver-dentro', '🔍', 'Ver por dentro (domínios magnéticos)', true)}
              <span class="grupo-icones" data-para="gaussimetro" role="group" aria-label="Unidade do mostrador">
                ${Object.entries(UNIDADES)
                  .map(([u, d]) => `<button type="button" class="botao-painel texto" data-acao="unidade" data-unidade="${u}" aria-pressed="false" aria-label="Unidade: ${d.nome}" data-dica="Unidade: ${d.nome}">${d.simbolo}</button>`)
                  .join('')}
              </span>
              <span class="grupo-icones" data-para="gaussimetro" role="group" aria-label="Eixos do visor">
                <span class="rotulo-grupo" aria-hidden="true">Eixos</span>
                ${Object.entries(EIXOS_VISOR)
                  .map(([e, d]) => `<button type="button" class="botao-painel texto" data-acao="eixos" data-eixos="${e}" aria-pressed="false" aria-label="Eixos ${d.nome}: ${d.descricao}" data-dica="Eixos ${d.nome}: ${d.descricao}">${e === 'tela' ? 'Tela' : 'Sonda'}</button>`)
                  .join('')}
              </span>
              ${botaoIcone('gaussimetro', 'vetores', '➚', 'Diagrama de vetores na ponta da sonda', true)}
              ${botaoIcone('gaussimetro', 'calculo', '🧮', 'Como é calculado?')}
              ${botaoIcone('gaussimetro', 'info-gaussimetro', 'ⓘ', 'Mais informações sobre o gaussímetro')}
              <button type="button" class="botao-painel perigo-painel" data-acao="remover" aria-label="Remover (Delete)" data-dica="Remover (Delete)">🗑</button>
            </div>
            <label class="controle-deslizante" data-para="ima">
              <span>Força</span>
              <input type="range" min="0.1" max="3" step="0.05" value="1" data-acao="forca-ima">
              <output data-saida="forca-ima">1,0 A·m²</output>
            </label>
            <label class="controle-deslizante" data-para="corrente">
              <span>Corrente</span>
              <input type="range" min="${CORRENTE.min}" max="${CORRENTE.max}" step="${CORRENTE.passo}" value="${CORRENTE.padrao}" data-acao="corrente">
              <output data-saida="corrente">5,0 A</output>
            </label>
            <label class="controle-deslizante" data-para="fio-deitado">
              <span>Comprimento</span>
              <input type="range" min="${FIO_DEITADO.comprimento.min * 100}" max="${FIO_DEITADO.comprimento.max * 100}" step="${FIO_DEITADO.comprimento.passo * 100}" value="${FIO_DEITADO.comprimento.padrao * 100}" data-acao="comprimento-fio">
              <output data-saida="comprimento-fio">16 cm</output>
            </label>
            <label class="controle-deslizante" data-para="fio-deitado">
              <span>Altura</span>
              <input type="range" min="${FIO_DEITADO.altura.min * 100}" max="${FIO_DEITADO.altura.max * 100}" step="${FIO_DEITADO.altura.passo * 100}" value="${FIO_DEITADO.altura.padrao * 100}" data-acao="altura-fio" aria-describedby="nota-altura-fio">
              <output data-saida="altura-fio">1,0 cm</output>
            </label>
            <p class="nota-painel" data-para="fio-deitado" id="nota-altura-fio">Altura do fio acima da mesa (onde ficam as bússolas).</p>
            <label class="controle-deslizante" data-para="voltas">
              <span>Voltas</span>
              <input type="range" min="1" max="20" step="1" value="5" data-acao="voltas">
              <output data-saida="voltas">5</output>
            </label>
            <p class="nota-painel" data-para="solenoide" data-saida="por-metro"></p>
            <p class="nota-painel" data-para="gaussimetro" data-saida="nota-eixos"></p>
          </div>
        </div>
        <div class="dica-icone" role="tooltip" hidden></div>
        <div class="painel-grafico" hidden role="region" aria-label="Gráfico das medidas do gaussímetro">
          <div class="grafico-topo">
            <div class="grafico-abas" role="tablist" aria-label="Tipo de gráfico">
              <button type="button" role="tab" class="aba" data-acao="aba-tempo" aria-selected="true">B × tempo</button>
              <button type="button" role="tab" class="aba" data-acao="aba-distancia" aria-selected="false">B × distância</button>
            </div>
            <div class="grafico-botoes">
              <button type="button" class="botao pequeno secundario" data-acao="gravar" aria-label="Pausar a gravação">⏸</button>
              <button type="button" class="botao pequeno secundario" data-acao="zerar">Zerar</button>
              <button type="button" class="botao pequeno" data-acao="log" aria-pressed="false" title="Escala log × log">log</button>
              <button type="button" class="botao pequeno secundario botao-tela-cheia" data-acao="tela-cheia-grafico" aria-pressed="false" aria-label="Abrir o gráfico em tela cheia">⛶</button>
              <button type="button" class="fechar" data-acao="fechar-grafico" aria-label="Fechar o gráfico">✕</button>
            </div>
          </div>
          <div class="grafico-area"><canvas></canvas></div>
          <p class="grafico-nota" data-saida="nota-grafico" aria-live="polite"></p>
        </div>
        <section class="painel-calculo" hidden aria-labelledby="titulo-calculo">
          <div class="calculo-topo">
            <strong id="titulo-calculo">Como é calculado?</strong>
            <button type="button" class="fechar" data-acao="fechar-calculo" aria-label="Fechar o painel Como é calculado">✕</button>
          </div>
          <div class="calculo-corpo">
            <p class="calculo-eixos">${EIXOS}</p>
            <p class="calculo-eixos" data-saida="calculo-eixos-visor"></p>
            <button type="button" class="botao pequeno secundario" data-acao="vetores" aria-pressed="false">➚ Diagrama de vetores na ponta da sonda</button>
            <h3>Passo a passo (ao vivo)</h3>
            <div class="calculo-vivo" data-saida="calculo-vivo"></div>
            <h3>Fórmulas</h3>
            <div class="grafico-abas" role="tablist" aria-label="Nível das fórmulas">
              <button type="button" role="tab" class="aba" data-acao="aba-calculo" data-aba="basico" aria-selected="true">Básico</button>
              <button type="button" role="tab" class="aba" data-acao="aba-calculo" data-aba="avancado" aria-selected="false">Avançado</button>
            </div>
            <div class="texto-calculo" data-aba-calculo="basico" role="tabpanel">${FORMULAS_BASICO}</div>
            <div class="texto-calculo" data-aba-calculo="avancado" role="tabpanel" hidden>${FORMULAS_AVANCADO}</div>
          </div>
        </section>
        <section class="painel-calculo painel-forcas" id="painel-forcas" hidden aria-labelledby="titulo-forcas">
          <div class="calculo-topo">
            <strong id="titulo-forcas">Como as forças são calculadas?</strong>
            <button type="button" class="fechar" data-acao="fechar-forcas" aria-label="Fechar o painel Como as forças são calculadas">✕</button>
          </div>
          <div class="calculo-corpo">
            <h3>Ao vivo: o ímã selecionado</h3>
            <div class="calculo-vivo" data-saida="forcas-vivo" aria-live="polite"></div>
            <h3>Explicação</h3>
            <div class="grafico-abas" role="tablist" aria-label="Nível da explicação">
              <button type="button" role="tab" class="aba" data-acao="aba-forcas" data-aba="basico" aria-selected="true">Básico</button>
              <button type="button" role="tab" class="aba" data-acao="aba-forcas" data-aba="avancado" aria-selected="false">Avançado</button>
            </div>
            <div class="texto-calculo" data-aba-forcas="basico" role="tabpanel">${TEXTO_FORCAS_BASICO}</div>
            <div class="texto-calculo" data-aba-forcas="avancado" role="tabpanel" hidden>${TEXTO_FORCAS_AVANCADO}</div>
          </div>
        </section>
        <section class="painel-oersted" hidden aria-labelledby="titulo-oersted">
          <div class="oersted-topo">
            <strong id="titulo-oersted">🧭 Experimento de Oersted</strong>
            <button type="button" class="fechar" data-acao="fechar-oersted" aria-label="Fechar o painel do experimento de Oersted">✕</button>
          </div>
          <p class="oersted-texto">${TEXTO_OERSTED}</p>
          <div class="oersted-botoes" role="group" aria-label="Corrente no fio">
            <button type="button" class="botao pequeno" data-acao="oersted-ligar">Ligar</button>
            <button type="button" class="botao pequeno secundario" data-acao="oersted-desligar">Desligar</button>
            <button type="button" class="botao pequeno secundario" data-acao="oersted-inverter">⇄ Inverter corrente</button>
          </div>
          <p class="oersted-estado" data-saida="oersted" aria-live="polite"></p>
        </section>
        <div class="aviso-ima" role="status" hidden>
          <p data-saida="aviso-ima"></p>
          <button type="button" class="fechar" data-acao="fechar-aviso" aria-label="Fechar o aviso">✕</button>
        </div>
        <p class="aviso-ferramenta" hidden>Arraste na tela para traçar a linha de medida. <button type="button" class="botao pequeno secundario" data-acao="cancelar-linha">Cancelar</button></p>
      </div>
      <nav class="barra-menus" aria-label="Menus da simulação">
        <div class="menu">
          <button type="button" class="botao" data-menu="adicionar" aria-expanded="false" aria-controls="menu-adicionar">Adicionar <span aria-hidden="true">▾</span></button>
          <div class="menu-painel menu-grade" id="menu-adicionar" hidden>
            ${ITENS_ADICIONAR.map(
              (i) => `<button type="button" class="item-adicionar" data-acao="${i.acao}" data-tipo="${i.tipo}"
                aria-label="Adicionar ${i.rotulo.toLowerCase()}">${ICONES[i.tipo]}<span>${i.nome}</span></button>`,
            ).join('')}
          </div>
        </div>
        <div class="menu">
          <button type="button" class="botao" data-menu="visualizar" aria-expanded="false" aria-controls="menu-visualizar">Visualizar <span aria-hidden="true">▾</span></button>
          <div class="menu-painel" id="menu-visualizar" hidden>
            ${opcao('grade', 'Grade de bússolas')}
            ${opcao('linhas', 'Linhas de campo')}
            ${opcao('campo-z', 'Campo saindo/entrando da tela (⊙ ⊗)')}
            ${opcao('regua', 'Régua')}
            ${opcao('terra', 'Campo da Terra')}
            <label class="controle-deslizante controle-terra">
              <span>Intensidade</span>
              <input type="range" min="10" max="65" step="1" value="25" data-acao="intensidade-terra">
              <output data-saida="terra">25 µT</output>
            </label>
          </div>
        </div>
        <div class="menu">
          <button type="button" class="botao" data-menu="medir" aria-expanded="false" aria-controls="menu-medir">Medir <span aria-hidden="true">▾</span></button>
          <div class="menu-painel" id="menu-medir" hidden>
            ${opcao('grafico', 'Gráfico')}
            <button type="button" class="item-menu" data-acao="medir-linha">📏 Medir ao longo de uma linha</button>
            <button type="button" class="item-menu" data-acao="apagar-linha">Apagar a linha de medida</button>
            ${opcao('incluir-terra', 'Incluir o campo da Terra nas medidas')}
            <p class="nota-menu" data-saida="nota-terra">Ligue o campo da Terra em Visualizar.</p>
            <button type="button" class="item-menu" data-acao="exportar">⬇ Exportar CSV (gráfico aberto)</button>
            <button type="button" class="item-menu" data-acao="importar">⬆ Importar CSV (phyphox)</button>
            <button type="button" class="item-menu" data-acao="remover-importado">Remover dados importados</button>
            <input type="file" accept=".csv,.txt,text/csv,text/plain" data-acao="arquivo" hidden>
          </div>
        </div>
        <button type="button" class="botao secundario" data-acao="reiniciar" aria-label="Reiniciar"><span class="longo">Reiniciar</span><span class="curto" aria-hidden="true">⟲</span></button>
      </nav>
      <p class="leitura somente-leitor" data-saida="leitura"></p>
      <dialog class="janela-info" aria-labelledby="titulo-info">
        <div class="caixa-info">
          <button type="button" class="fechar" data-acao="fechar-info" aria-label="Fechar">✕</button>
          <div class="texto-info">${TEXTO_GAUSSIMETRO}</div>
          <div class="rodape-info"><button type="button" class="botao" data-acao="fechar-info">Fechar</button></div>
        </div>
      </dialog>
    </section>
  `;

  const $ = (sel) => raiz.querySelector(sel);
  const canvas = $('.canvas-principal');
  let ctx = canvas.getContext('2d'); // troca para a camada fixa ao desenhá-la
  const painelIma = $('.painel-ima');
  const nomeIma = $('#nome-ima');
  const entradaForca = $('[data-acao="forca-ima"]');
  const saidaForca = $('[data-saida="forca-ima"]');
  const entradaCorrente = $('[data-acao="corrente"]');
  const saidaCorrente = $('[data-saida="corrente"]');
  const entradaVoltas = $('[data-acao="voltas"]');
  const saidaVoltas = $('[data-saida="voltas"]');
  const saidaPorMetro = $('[data-saida="por-metro"]');
  const entradaComprimento = $('[data-acao="comprimento-fio"]');
  const saidaComprimento = $('[data-saida="comprimento-fio"]');
  const entradaAltura = $('[data-acao="altura-fio"]');
  const saidaAltura = $('[data-saida="altura-fio"]');
  const painelOersted = $('.painel-oersted');
  const saidaOersted = $('[data-saida="oersted"]');
  const controlesDoPainel = raiz.querySelectorAll('.painel-ima [data-para]');
  const entradaTerra = $('[data-acao="intensidade-terra"]');
  const saidaTerra = $('[data-saida="terra"]');
  const notaTerra = $('[data-saida="nota-terra"]');
  const entradaArquivo = $('[data-acao="arquivo"]');
  const avisoFerramenta = $('.aviso-ferramenta');
  const avisoIma = $('.aviso-ima');
  const textoAvisoIma = $('[data-saida="aviso-ima"]');
  const botoesCorte = raiz.querySelectorAll('[data-acao="quebrar"]');
  const saidaLeitura = $('[data-saida="leitura"]');
  const botoesMenu = raiz.querySelectorAll('[data-menu]');
  const painelGrafico = $('.painel-grafico');
  const janelaInfo = $('.janela-info');
  const botoesUnidade = raiz.querySelectorAll('[data-acao="unidade"]');
  const botoesEixos = raiz.querySelectorAll('[data-acao="eixos"]');
  const notaEixos = $('[data-saida="nota-eixos"]');
  const barraMesa = $('.barra-mesa');
  const textoInfo = $('.janela-info .texto-info');
  const botaoZoom = $('[data-acao="zoom-normal"]');
  const dica = $('.dica');
  const botaoTelaCheia = $('[data-acao="tela-cheia-grafico"]');
  let grafico = null; // painel do gráfico (criado mais abaixo)

  // ---- Estado (posições em metros, origem no centro do canvas) ----
  let proximoIdGaussimetro = 1;
  let proximoIdBussola = 1;
  const estadoInicial = () => ({
    imas: [criarFonte('barra', 0, 0, 0)], // ímãs e fontes de corrente
    bussolas: [], // bússolas avulsas: { id, x, y, angulo, velocidade }
    // (x, y) = ponta da sonda (o ponto de medida); a sonda aponta para o ímã;
    // (mx, my) = centro do mostrador (posto na primeira vez que é desenhado)
    gaussimetros: [{ id: proximoIdGaussimetro++, x: 0.075, y: 0, angulo: -Math.PI / 2, unidade: 'uT', eixos: 'tela' }],
    selecao: null, // { tipo: 'ima' | 'bussola' | 'gaussimetro', id }
    mostrarGrade: true,
    mostrarLinhas: false,
    mostrarCampoZ: true, // símbolos ⊙/⊗ do campo perpendicular à tela (fios deitados)
    oersted: null, // id do fio do experimento de Oersted (painel aberto), ou null
    terra: { ligado: false, microtesla: 25 },
    regua: { visivel: false, x: -0.1, y: 0.09, angulo: 0 },
    incluirTerra: true, // o gaussímetro mede também o campo da Terra (se ligado)
    linhaMedida: null, // { a: {x, y}, b: {x, y} } em metros
    verDentro: false, // mostra os domínios magnéticos dentro dos ímãs
    calculoId: null, // gaussímetro do painel "Como é calculado?" (ou null)
    vetores: false, // diagrama de vetores na ponta das sondas
    vetoresJaLigado: false, // o painel liga o diagrama na primeira vez que abre
    interacao: true, // os ímãs se movem empurrados pelas forças magnéticas
    pausado: false,
    camaraLenta: false,
    mostrarForcas: true, // setas de força e arcos de torque nos ímãs
  });
  let estado = estadoInicial();

  let largura = 0; // pixels CSS
  let altura = 0;
  let escala = 1; // pixels por metro (com o zoom)
  let escalaBase = 1; // pixels por metro sem zoom: o mundo é o que cabe na tela assim
  let zoom = 1; // zoom da pinça (1 = sem zoom)
  let centroVista = { x: 0, y: 0 }; // ponto do mundo no centro da tela (m)
  const toques = new Map(); // dedos na tela: pointerId → posição (px)
  let gesto = null; // gesto de dois dedos: zoom ou girar um ímã
  const ritmo = criarRitmo(); // em celulares lentos, desenha a ~30 quadros/s
  let desenhoPendente = false;
  let arrasto = null;
  let fontes = null; // dipolos + campo uniforme (cache)
  let separadasMedida = null; // o que o gaussímetro mede, fonte por fonte (cache)
  let linhas = null; // linhas de campo em metros (cache)
  let tempoLinhas = 0; // ms gastos no último cálculo das linhas
  let animando = false; // há agulhas de bússola em movimento?
  let ferramentaLinha = false; // esperando o arraste que traça a linha de medida
  let transicao = null; // pedaços de ímã se movendo sozinhos (quebrar, juntar)
  let previaCorte = null; // corte cuja linha tracejada aparece sobre o ímã
  // Interação entre ímãs (mesa lisa)
  const movimento = new Map(); // id do ímã → { vx, vy, w }
  let mesaRodando = false;
  let ultimoPassoMesa = 0;
  let quietoDesde = 0;
  let forcasAtuais = null; // forças e torques calculados (cache)
  const paresAvisados = new Map(); // par de ímãs → 'atrai' | 'repele'
  let ultimoAvisoPar = 0;
  let relogioAviso = 0;
  // Camada fixa: tudo o que não muda enquanto só as agulhas se mexem
  // (fundo, linhas, grade, ímãs, régua). É redesenhada só quando algo muda.
  const camadaFixa = document.createElement('canvas');
  const ctxFixo = camadaFixa.getContext('2d');
  let camadaValida = false;
  let desmontado = false; // saiu da página: a animação para
  let ultimoQuadro = 0;
  // quem pede menos movimento no sistema vê a agulha já alinhada, sem oscilar
  const reduzirMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // ---- Conversões de coordenadas ----
  const paraTela = (x, y) => ({
    x: largura / 2 + (x - centroVista.x) * escala,
    y: altura / 2 + (y - centroVista.y) * escala,
  });
  const paraMundoTela = (px, py) => ({
    x: centroVista.x + (px - largura / 2) / escala,
    y: centroVista.y + (py - altura / 2) / escala,
  });
  /** Parte do mundo que aparece na tela agora (com o zoom). */
  const vista = () => ({
    x0: centroVista.x - largura / 2 / escala,
    x1: centroVista.x + largura / 2 / escala,
    y0: centroVista.y - altura / 2 / escala,
    y1: centroVista.y + altura / 2 / escala,
  });
  /** O mundo inteiro: a tela sem zoom (os objetos ficam sempre dentro dela). */
  const vistaBase = () => ({
    x0: -largura / 2 / escalaBase,
    x1: largura / 2 / escalaBase,
    y0: -altura / 2 / escalaBase,
    y1: altura / 2 / escalaBase,
  });

  /** Objeto selecionado de um tipo (ou null). */
  const selecionadoDe = (tipo, lista) =>
    estado.selecao?.tipo === tipo ? lista.find((o) => o.id === estado.selecao.id) ?? null : null;
  /** Ímã ou fonte de corrente selecionada (ou null). */
  const selecionado = () => selecionadoDe('ima', estado.imas);
  const bussolaSelecionada = () => selecionadoDe('bussola', estado.bussolas);
  const gaussimetroSelecionado = () => selecionadoDe('gaussimetro', estado.gaussimetros);
  const numeroGaussimetro = (g) => estado.gaussimetros.indexOf(g) + 1;
  /** "Gaussímetro" ou, se houver mais de um, "Gaussímetro 2". */
  const nomeGaussimetro = (g) =>
    estado.gaussimetros.length > 1 ? `Gaussímetro ${numeroGaussimetro(g)}` : 'Gaussímetro';

  /** Algo nos ímãs ou na Terra mudou: o campo precisa ser recalculado. */
  function campoMudou() {
    invalidarCampo();
    acordarMesa();
  }

  function invalidarCampo() {
    fontes = null;
    separadasMedida = null;
    linhas = null;
    forcasAtuais = null;
    grafico?.linhaMudou();
  }

  const terraAtual = () => (estado.terra.ligado ? campoTerra(estado.terra.microtesla) : null);

  function obterFontes() {
    fontes ??= montarFontes(estado.imas, terraAtual());
    return fontes;
  }

  /** O gaussímetro mede o campo dos ímãs e correntes e, se a opção estiver
   *  ligada, também o da Terra. */
  const terraNaMedida = () => (estado.incluirTerra ? terraAtual() : null);

  const campoEm = (x, y) => campoTotal(obterFontes(), x, y);
  /** Ímã ou fio (condutor) que contém o ponto, ou undefined. */
  const fonteEm = (x, y, folga = 0) => estado.imas.find((i) => dentroDaFonte(i, x, y, folga));
  const dentroDeAlgumIma = (x, y, folga = 0) => fonteEm(x, y, folga) !== undefined;

  /** O campo na ponta da sonda, fonte por fonte, e a leitura do visor
   *  (calculada a partir da soma dessas parcelas), ou null dentro de um ímã. */
  function medidaDe(g) {
    if (dentroDeAlgumIma(g.x, g.y)) return null;
    separadasMedida ??= separarFontes(estado.imas, terraNaMedida());
    return medirNaSonda(separadasMedida, g.x, g.y, g.angulo, g.eixos);
  }

  /** Leitura do gaussímetro na ponta da sonda (µT, eixos da sonda), ou
   *  null dentro de um ímã. É o mesmo total da tabela "Como é calculado?". */
  const leituraDe = (g) => medidaDe(g)?.leitura ?? null;

  /** Posição (px) da alça de girar de um ímã. */
  function alcaIma(ima) {
    const c = paraTela(ima.x, ima.y);
    const d = alcanceDaFonte(ima) * escala + 26;
    return { x: c.x + d * Math.cos(ima.angulo), y: c.y + d * Math.sin(ima.angulo) };
  }

  // ---- Gaussímetro: geometria em pixels ----
  /** Vetor da direção da ponta da sonda (do cabo para a ponta), na tela. */
  const direcaoPonta = (g) => ({ x: Math.sin(g.angulo), y: -Math.cos(g.angulo) });

  /** Fim do cabo da sonda (px), onde sai o fio para o mostrador. */
  function fimDoCabo(g) {
    const p = paraTela(g.x, g.y);
    const d = direcaoPonta(g);
    return { x: p.x - d.x * COMPRIMENTO_SONDA, y: p.y - d.y * COMPRIMENTO_SONDA };
  }

  /** Ponto (px) da tela no referencial da sonda (origem na ponta; v cresce
   *  da ponta para o cabo). */
  function localSonda(g, px, py) {
    const s = paraTela(g.x, g.y);
    const dx = px - s.x;
    const dy = py - s.y;
    const co = Math.cos(g.angulo);
    const si = Math.sin(g.angulo);
    return { u: dx * co + dy * si, v: -dx * si + dy * co };
  }

  function sobreSonda(g, px, py, folga = 6) {
    const { u, v } = localSonda(g, px, py);
    return Math.abs(u) <= SONDA_PX.larguraCabo / 2 + folga && v >= -folga && v <= COMPRIMENTO_SONDA + folga;
  }

  /** Alça de girar a sonda: na frente da ponta. */
  function alcaSonda(g) {
    const s = paraTela(g.x, g.y);
    const d = direcaoPonta(g);
    return {
      ponta: { x: s.x + d.x * 8, y: s.y + d.y * 8 },
      alca: { x: s.x + d.x * 34, y: s.y + d.y * 34 },
    };
  }

  /** Caixa do mostrador na tela (px): canto de cima à esquerda e tamanho. */
  /** No celular, o mostrador é menor (só o visor) e pode ser recolhido. */
  const modoMostrador = (g) => (noCelular() ? (g.recolhido ? 'recolhido' : 'compacto') : 'completo');
  const tamanhoMostrador = (g) => tamanhoDoMostrador(modoMostrador(g));

  function caixaMostrador(g) {
    const c = paraTela(g.mx, g.my);
    const { largura: w, altura: h } = tamanhoMostrador(g);
    return { x: c.x - w / 2, y: c.y - h / 2, w, h };
  }

  function sobreMostrador(g, px, py) {
    if (g.mx === undefined) return false;
    const k = caixaMostrador(g);
    return px >= k.x - 3 && px <= k.x + k.w + 3 && py >= k.y - 3 && py <= k.y + k.h + 3;
  }

  /** Retângulos (px) que o mostrador de `exceto` não deve cobrir. */
  function ocupados(exceto) {
    const caixas = estado.imas.map((ima) => {
      const q = paraTela(ima.x, ima.y);
      const r = raioDaFonte(ima) * escala + 8;
      return { x0: q.x - r, x1: q.x + r, y0: q.y - r, y1: q.y + r };
    });
    for (const g of estado.gaussimetros) {
      const a = paraTela(g.x, g.y);
      const b = fimDoCabo(g);
      caixas.push({
        x0: Math.min(a.x, b.x) - 10,
        x1: Math.max(a.x, b.x) + 10,
        y0: Math.min(a.y, b.y) - 10,
        y1: Math.max(a.y, b.y) + 10,
      });
      if (g !== exceto && g.mx !== undefined) {
        const k = caixaMostrador(g);
        caixas.push({ x0: k.x - 6, x1: k.x + k.w + 6, y0: k.y - 6, y1: k.y + k.h + 6 });
      }
    }
    return caixas;
  }

  /** Põe o mostrador num lugar livre perto do fim do cabo da sonda. */
  function posicionarMostrador(g) {
    const { largura: w, altura: h } = tamanhoMostrador(g);
    const e = fimDoCabo(g);
    const d = direcaoPonta(g);
    const atras = { x: -d.x, y: -d.y };
    const lado = { x: -d.y, y: d.x };
    const dist = 40 + Math.max(w, h) / 2;
    const candidatos = [
      { x: e.x + atras.x * dist, y: e.y + atras.y * dist },
      { x: e.x + lado.x * dist, y: e.y + lado.y * dist },
      { x: e.x - lado.x * dist, y: e.y - lado.y * dist },
      { x: e.x + (atras.x + lado.x) * dist, y: e.y + (atras.y + lado.y) * dist },
      { x: e.x + (atras.x - lado.x) * dist, y: e.y + (atras.y - lado.y) * dist },
      { x: e.x + lado.x * dist * 1.8, y: e.y + lado.y * dist * 1.8 },
      { x: e.x - lado.x * dist * 1.8, y: e.y - lado.y * dist * 1.8 },
    ];
    // o painel do gráfico, se aberto, cobre a parte de baixo
    const baixo = altura - (grafico?.visivel ? painelGrafico.offsetHeight + 8 : 0);
    // cada lugar candidato é trazido para dentro da tela
    const dentro = (c) => ({
      x: Math.max(w / 2 + 4, Math.min(largura - w / 2 - 4, c.x)),
      y: Math.max(h / 2 + 4, Math.min(Math.max(h / 2 + 4, baixo - h / 2 - 4), c.y)),
    });
    const caixas = ocupados(g);
    // a faixa de cima fica para o painel do objeto selecionado
    if (altura > 320) caixas.push({ x0: 0, x1: largura, y0: 0, y1: largura < 600 ? 100 : 70 });
    const livre = (c) =>
      caixas.every((k) => c.x - w / 2 >= k.x1 || c.x + w / 2 <= k.x0 || c.y - h / 2 >= k.y1 || c.y + h / 2 <= k.y0);
    const lugares = candidatos.map(dentro);
    const c = lugares.find(livre) ?? lugares[0];
    const m = paraMundoTela(c.x, c.y);
    g.mx = m.x;
    g.my = m.y;
    limitarMostrador(g);
  }

  /** Mantém o mostrador inteiro dentro da tela. */
  function limitarMostrador(g) {
    if (g.mx === undefined) return;
    // dentro do mundo (a tela sem zoom); o tamanho em px não muda com o zoom
    const t = tamanhoMostrador(g);
    const mx = Math.max(0, largura / 2 / escalaBase - (t.largura / 2 + 2) / escala);
    const my = Math.max(0, altura / 2 / escalaBase - (t.altura / 2 + 2) / escala);
    g.mx = Math.max(-mx, Math.min(mx, g.mx));
    g.my = Math.max(-my, Math.min(my, g.my));
  }

  // ---- Régua ----
  const comprimentoCm = () => comprimentoRegua(Math.min(largura, altura) / escalaBase);

  /** Coordenadas (px) de um ponto da tela no referencial da régua. */
  function localRegua(px, py) {
    const z = paraTela(estado.regua.x, estado.regua.y);
    const c = Math.cos(estado.regua.angulo);
    const s = Math.sin(estado.regua.angulo);
    const dx = px - z.x;
    const dy = py - z.y;
    return { u: dx * c + dy * s, v: -dx * s + dy * c };
  }

  function alcaRegua() {
    const z = paraTela(estado.regua.x, estado.regua.y);
    const u = comprimentoCm() * (escala / 100) + REGUA_PX.folga + 18 + 24;
    const v = REGUA_PX.altura / 2;
    const c = Math.cos(estado.regua.angulo);
    const s = Math.sin(estado.regua.angulo);
    return {
      ponta: { x: z.x + (u - 24) * c - v * s, y: z.y + (u - 24) * s + v * c },
      alca: { x: z.x + u * c - v * s, y: z.y + u * s + v * c },
    };
  }

  function sobreRegua(px, py) {
    if (!estado.regua.visivel) return false;
    const { u, v } = localRegua(px, py);
    const L = comprimentoCm() * (escala / 100);
    return u >= -REGUA_PX.folga && u <= L + REGUA_PX.folga + 18 && v >= 0 && v <= REGUA_PX.altura;
  }

  /** Mantém os objetos dentro da área visível. */
  function limitarPosicoes() {
    const mx = largura / 2 / escalaBase;
    const my = altura / 2 / escalaBase;
    const pontos = [...estado.imas, ...estado.gaussimetros, estado.regua];
    if (estado.linhaMedida) pontos.push(estado.linhaMedida.a, estado.linhaMedida.b);
    for (const obj of pontos) {
      obj.x = Math.max(-mx, Math.min(mx, obj.x));
      obj.y = Math.max(-my, Math.min(my, obj.y));
    }
    // a bússola avulsa fica inteira à vista
    for (const b of estado.bussolas) {
      const r = raioBussola(b) / escalaBase;
      b.x = Math.max(-mx + r, Math.min(mx - r, b.x));
      b.y = Math.max(-my + r, Math.min(my - r, b.y));
    }
    for (const g of estado.gaussimetros) limitarMostrador(g);
  }

  // ---- Desenho ----
  function pedirDesenho() {
    camadaValida = false; // algo mudou por ação do usuário
    if (desenhoPendente || animando) return; // a animação já vai redesenhar
    desenhoPendente = true;
    requestAnimationFrame(() => {
      desenhoPendente = false;
      desenhar();
    });
  }

  function desenhar() {
    if (desmontado) return;
    const t0 = performance.now();
    if (!camadaValida) {
      desenharCamadaFixa();
      camadaValida = true;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(camadaFixa, 0, 0);
    ctx.restore();
    desenharBussolasAvulsas();
    desenharFiosDeitados();
    desenharGaussimetros();
    atualizarCalculo();
    posicionarPainel();
    atualizarForcas();
    atualizarOersted();
    ritmo.medir(performance.now() - t0);
    if (!animando && estado.bussolas.some((b) => !emRepouso(b, campoEm(b.x, b.y)))) {
      iniciarAnimacao();
    }
  }

  /** Desenha na camada fixa (as funções de desenho usam `ctx`). */
  function desenharCamadaFixa() {
    const principal = ctx;
    ctx = ctxFixo;
    try {
      desenharFixos();
    } finally {
      ctx = principal;
    }
  }

  function desenharFixos() {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, largura, altura);

    if (estado.mostrarLinhas) {
      const adiar = (arrasto?.mudaCampo || gesto || transicao || mesaRodando) && tempoLinhas > TEMPO_MAX_LINHAS;
      if (!linhas && !adiar) {
        const t0 = performance.now();
        // no celular, menos linhas (e menos ainda se a animação estiver pesada)
        const densidade = noCelular() ? DENSIDADE_LINHAS_CELULAR * (ritmo.economia ? 0.75 : 1) : 1;
        linhas = calcularLinhas(estado.imas, montarFontes(estado.imas, terraAtual(), true), vista(), escala, { densidade });
        tempoLinhas = performance.now() - t0;
      }
      if (linhas) desenharLinhas(ctx, linhas.map((l) => l.map((p) => paraTela(p.x, p.y))));
    }

    if (estado.mostrarGrade) desenharBussolas();
    if (estado.mostrarCampoZ) desenharCampoPerpendicular();
    const sel = selecionado();
    for (const ima of estado.imas) {
      const centro = paraTela(ima.x, ima.y);
      // o fio deitado passa por cima das bússolas: é desenhado depois delas (em desenhar)
      if (ima.tipo === 'fioDeitado') continue;
      if (ehCorrente(ima.tipo)) desenharCorrente(ctx, ima, centro, escala, ima === sel, MEDIDAS_CORRENTES);
      else desenharIma(ctx, ima, centro, escala, ima === sel, { verDentro: estado.verDentro });
    }
    desenharForcasDosImas();
    if (sel && previaCorte && !transicao && cortesDoIma(sel).includes(previaCorte)) {
      desenharLinhaDoCorte(ctx, sel, paraTela(sel.x, sel.y), escala, previaCorte);
    }
    if (sel && podeGirar(sel) && sel.tipo !== 'fioDeitado') desenharAlcaIma(sel);
    if (estado.regua.visivel) {
      const z = paraTela(estado.regua.x, estado.regua.y);
      desenharRegua(ctx, z, estado.regua.angulo, comprimentoCm(), escala);
      const { ponta, alca } = alcaRegua();
      desenharAlca(ctx, ponta, alca);
    }
    if (estado.linhaMedida) {
      const { a, b } = estado.linhaMedida;
      desenharLinhaMedida(ctx, paraTela(a.x, a.y), paraTela(b.x, b.y), escala / 100);
    }
    if (estado.terra.ligado) {
      // no canto de cima; se o painel do ímã cobrir esse canto, logo abaixo dele
      let y = barraMesa.offsetHeight + 48;
      if (!painelIma.hidden) {
        const painel = painelIma.getBoundingClientRect();
        const area = canvas.getBoundingClientRect();
        if (painel.right - area.left > largura - 72) y = painel.bottom - area.top + 42;
      }
      desenharNorte(ctx, largura - 34, y);
    }
  }

  function desenharAlcaIma(ima) {
    const c = paraTela(ima.x, ima.y);
    const d = alcanceDaFonte(ima) * escala;
    desenharAlca(ctx, { x: c.x + d * Math.cos(ima.angulo), y: c.y + d * Math.sin(ima.angulo) }, alcaIma(ima));
  }

  /** Fios deitados: por cima das bússolas (também das avulsas), como no experimento de Oersted. */
  function desenharFiosDeitados() {
    const sel = selecionado();
    for (const ima of estado.imas) {
      if (ima.tipo !== 'fioDeitado') continue;
      desenharFioDeitado(ctx, ima, paraTela(ima.x, ima.y), escala, ima === sel);
      if (ima === sel) desenharAlcaIma(ima);
    }
  }

  /**
   * Componente do campo perpendicular à tela (só existe com fios deitados):
   * símbolos ⊙ (saindo) e ⊗ (entrando) entre as bússolas da grade, mais
   * fortes onde o campo é maior.
   */
  function desenharCampoPerpendicular() {
    if (!estado.imas.some((o) => o.tipo === 'fioDeitado' && o.ligado !== false)) return;
    const espaco = noCelular() ? ESPACO_BUSSOLAS_CELULAR : ESPACO_BUSSOLAS;
    const colunas = Math.floor(largura / espaco);
    const filas = Math.floor(altura / espaco);
    const x0 = (largura - (colunas - 1) * espaco) / 2;
    const y0 = (altura - (filas - 1) * espaco) / 2;
    const pontos = [];
    let maior = 0;
    for (let i = -1; i < colunas; i++) {
      for (let j = -1; j < filas; j++) {
        // no meio de quatro bússolas da grade, para não cobrir as agulhas
        const px = x0 + (i + 0.5) * espaco;
        const py = y0 + (j + 0.5) * espaco;
        if (px < 6 || py < 6 || px > largura - 6 || py > altura - 6) continue;
        const p = paraMundoTela(px, py);
        const bz = campoEm(p.x, p.y).bz ?? 0;
        if (Math.abs(bz) < CAMPO_Z_MINIMO) continue;
        pontos.push({ px, py, bz });
        maior = Math.max(maior, Math.abs(bz));
      }
    }
    if (!pontos.length) return;
    const raio = noCelular() ? 7 : 6;
    for (const q of pontos) {
      // bz interno entra na tela: negativo = saindo (⊙)
      desenharCampoZ(ctx, { x: q.px, y: q.py }, raio, q.bz < 0, Math.sqrt(Math.abs(q.bz) / maior));
    }
    // no canto de baixo à esquerda; no celular deitado, o painel do
    // experimento de Oersted fica ali, e a legenda vai para a direita
    const y = altura - (grafico?.visivel ? painelGrafico.offsetHeight + 8 : 0) - 52;
    if (!painelOersted.hidden && noCelular() && ehDeitado()) desenharLegendaCampoZ(ctx, largura - 8, y, true);
    else desenharLegendaCampoZ(ctx, 8, y);
  }

  function desenharBussolasAvulsas() {
    const sel = bussolaSelecionada();
    for (const b of estado.bussolas) {
      const p = paraTela(b.x, b.y);
      desenharBussolaAvulsa(ctx, p, raioBussola(b), b.angulo, b === sel);
      if (precisaAvisoSemTerra(campoEm(b.x, b.y), estado.terra.ligado)) {
        desenharAvisoBussola(ctx, p, raioBussola(b), largura, altura, [
          'Sem o campo da Terra, a agulha',
          'não teria para onde apontar.',
        ]);
      }
    }
  }

  /** Gaussímetros: o fio, a sonda e o mostrador com Bx, By e |B|. */
  function desenharGaussimetros() {
    const sel = gaussimetroSelecionado();
    const textos = [];
    for (const g of estado.gaussimetros) {
      if (g.mx === undefined) posicionarMostrador(g);
      // fio da sonda até o lado do mostrador que está de frente para ela
      const e = fimDoCabo(g);
      const d = direcaoPonta(g);
      const k = caixaMostrador(g);
      const cx = k.x + k.w / 2;
      const cy = k.y + k.h / 2;
      const deLado = Math.abs(e.x - cx) / k.w > Math.abs(e.y - cy) / k.h;
      const ate = deLado
        ? { x: e.x < cx ? k.x : k.x + k.w, y: cy }
        : { x: cx, y: e.y < cy ? k.y : k.y + k.h };
      const dirAte = deLado ? { x: e.x < cx ? -1 : 1, y: 0 } : { x: 0, y: e.y < cy ? -1 : 1 };
      desenharFioSonda(ctx, e, { x: -d.x, y: -d.y }, ate, dirAte);
    }
    for (const g of estado.gaussimetros) {
      desenharSonda(ctx, paraTela(g.x, g.y), g.angulo, g === sel);
      if (g === sel) {
        const { ponta, alca } = alcaSonda(g);
        desenharAlca(ctx, ponta, alca);
      }
    }
    if (estado.vetores) {
      for (const g of estado.gaussimetros) {
        const m = medidaDe(g);
        if (m) desenharVetoresSonda(ctx, paraTela(g.x, g.y), m.parcelas, m.total, COR_TOTAL);
      }
    }
    for (const g of estado.gaussimetros) {
      const fonte = fonteEm(g.x, g.y);
      const l = fonte ? null : leituraDe(g);
      const titulo = nomeGaussimetro(g);
      const f = (v) => formatarCampo(v, g.unidade);
      const k = caixaMostrador(g);
      const aviso = fonte ? (ehCorrente(fonte.tipo) ? 'dentro do fio' : 'dentro do ímã') : '';
      desenharMostrador(ctx, k.x, k.y, {
        modo: modoMostrador(g),
        titulo,
        unidade: g.unidade,
        eixos: g.eixos,
        angulo: g.angulo,
        selecionado: g === sel,
        aviso,
        linhas: l && [
          { rotulo: 'Bx', valor: f(l.bx), cor: '#b71c1c' },
          { rotulo: 'By', valor: f(l.by), cor: '#0d3c7a' },
          // com fios deitados, também a componente perpendicular à tela (+ saindo)
          ...(l.bz !== undefined ? [{ rotulo: 'Bz', valor: f(l.bz), cor: '#00796b' }] : []),
          { rotulo: '|B|', valor: f(l.b) },
        ],
      });
      const z = l?.bz !== undefined ? `, Bz ${f(l.bz)} (positivo saindo da tela)` : '';
      textos.push(l ? `${titulo}: Bx ${f(l.bx)}, By ${f(l.by)}${z}, |B| ${f(l.b)}.` : `${titulo}: ${aviso}.`);
    }
    saidaLeitura.textContent = textos.join(' ');
  }

  // ---- Animação das agulhas (só roda enquanto alguma agulha se mexe) ----
  function iniciarAnimacao() {
    animando = true;
    ultimoQuadro = performance.now();
    requestAnimationFrame(quadroAnimacao);
  }

  function quadroAnimacao(agora) {
    if (desmontado) return;
    if (!ritmo.deveDesenhar(agora)) {
      requestAnimationFrame(quadroAnimacao); // celular lento: pula este quadro
      return;
    }
    // limita o passo, por exemplo ao voltar de outra aba do navegador
    const dt = Math.min(0.05, Math.max(0, (agora - ultimoQuadro) / 1000));
    ultimoQuadro = agora;
    let algumaSeMexe = false;
    for (const b of estado.bussolas) {
      const campo = campoEm(b.x, b.y);
      if (reduzirMovimento) {
        if (campo.bx || campo.by) b.angulo = Math.atan2(campo.by, campo.bx);
        b.velocidade = 0;
      } else {
        passoAgulha(b, campo, dt);
      }
      if (!emRepouso(b, campo)) algumaSeMexe = true;
    }
    animando = false;
    desenhar();
    if (algumaSeMexe && !animando) {
      animando = true;
      requestAnimationFrame(quadroAnimacao);
    }
  }

  function desenharBussolas() {
    const espaco = noCelular() ? ESPACO_BUSSOLAS_CELULAR : ESPACO_BUSSOLAS;
    const colunas = Math.floor(largura / espaco);
    const filas = Math.floor(altura / espaco);
    const x0 = (largura - (colunas - 1) * espaco) / 2;
    const y0 = (altura - (filas - 1) * espaco) / 2;
    const raio = espaco * 0.36;
    const folga = raio / escala;
    for (let i = 0; i < colunas; i++) {
      for (let j = 0; j < filas; j++) {
        const px = x0 + i * espaco;
        const py = y0 + j * espaco;
        const p = paraMundoTela(px, py);
        if (dentroDeAlgumIma(p.x, p.y, folga)) continue;
        const b = campoEm(p.x, p.y);
        const ang = modulo(b) > CAMPO_DESPREZIVEL ? Math.atan2(b.by, b.bx) : null;
        desenharBussola(ctx, px, py, raio, ang, estado.mostrarLinhas);
      }
    }
  }

  // ---- Tamanho do canvas ----
  function redimensionar() {
    const caixa = canvas.parentElement.getBoundingClientRect();
    largura = Math.max(1, Math.floor(caixa.width));
    altura = Math.max(1, Math.floor(caixa.height));
    // limita a densidade de pixels para não pesar em celulares simples
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    camadaFixa.width = canvas.width;
    camadaFixa.height = canvas.height;
    ctxFixo.setTransform(dpr, 0, 0, dpr, 0, 0);
    camadaValida = false;
    escalaBase = Math.min(largura, altura) / LARGURA_VISIVEL;
    escala = escalaBase * zoom;
    centroVista = limitarCentro(centroVista, zoom, escalaBase, largura, altura);
    limitarPosicoes();
    campoMudou();
    desenhar();
  }

  // ---- Adicionar, selecionar, remover ----
  /**
   * Procura um lugar livre perto do centro para um objeto de raio r (m).
   * Se a tela estiver cheia, escolhe o lugar menos ocupado.
   */
  function lugarLivre(r) {
    const v = vista();
    // deixa livre a faixa de cima, onde aparece o painel do objeto selecionado
    const topo = v.y0 + (altura > 320 ? 100 : 0) / escala;
    // e a de baixo, se o gráfico estiver aberto
    const baixo = v.y1 - (grafico?.visivel ? painelGrafico.offsetHeight : 0) / escala;
    const raioMostrador = Math.hypot(MOSTRADOR_PX.largura, MOSTRADOR_PX.altura) / 2 / escala; // (o maior tamanho)
    let melhor = { x: 0, y: 0 };
    let maiorFolga = -Infinity;
    for (let k = 0; k < 400; k++) {
      const ang = k * 2.4;
      const dist = 0.018 * Math.sqrt(k);
      const x = dist * Math.cos(ang);
      const y = dist * Math.sin(ang);
      if (x - r < v.x0 || x + r > v.x1 || y - r < topo || y + r > baixo) continue;
      // folga: quanto sobra até encostar no objeto mais próximo (m)
      let folga = Infinity;
      for (const o of estado.gaussimetros) {
        // a sonda (pelo meio dela) e o mostrador
        const d = direcaoPonta(o);
        const meio = COMPRIMENTO_SONDA / 2 / escala;
        const sx = o.x - d.x * meio;
        const sy = o.y - d.y * meio;
        folga = Math.min(folga, Math.hypot(sx - x, sy - y) - (r + meio));
        if (o.mx !== undefined) folga = Math.min(folga, Math.hypot(o.mx - x, o.my - y) - (r + raioMostrador));
      }
      for (const o of estado.imas) {
        folga = Math.min(folga, Math.hypot(o.x - x, o.y - y) - (raioDaFonte(o) + r + 0.01));
      }
      for (const o of estado.bussolas) {
        folga = Math.min(folga, Math.hypot(o.x - x, o.y - y) - (raioBussola(o) + 6) / escala - r);
      }
      if (folga > 0) return { x, y };
      if (folga > maiorFolga) {
        maiorFolga = folga;
        melhor = { x, y };
      }
    }
    return melhor;
  }

  function adicionarIma(tipo) {
    if (estado.imas.length >= MAX_IMAS) return;
    const { x, y } = lugarLivre(raioDaFonte(criarFonte(tipo)));
    const ima = criarFonte(tipo, x, y, 0);
    estado.imas.push(ima);
    selecionar({ tipo: 'ima', id: ima.id });
    campoMudou();
  }

  function adicionarBussola() {
    if (estado.bussolas.length >= MAX_BUSSOLAS) return;
    const { x, y } = lugarLivre((RAIO_BUSSOLA + 4) / escala);
    // a agulha começa apontando para a direita (leste) e depois se alinha
    const b = { id: proximoIdBussola++, x, y, angulo: 0, velocidade: 0 };
    estado.bussolas.push(b);
    selecionar({ tipo: 'bussola', id: b.id });
  }

  function adicionarGaussimetro() {
    if (estado.gaussimetros.length >= MAX_GAUSSIMETROS) return;
    const meio = COMPRIMENTO_SONDA / 2 / escala;
    const { x, y } = lugarLivre(meio);
    // a sonda fica deitada, com a ponta para a esquerda
    const g = { id: proximoIdGaussimetro++, x: x - meio, y, angulo: -Math.PI / 2, unidade: 'uT', eixos: 'tela' };
    estado.gaussimetros.push(g);
    limitarPosicoes();
    posicionarMostrador(g);
    selecionar({ tipo: 'gaussimetro', id: g.id });
  }

  function removerSelecionado() {
    if (transicao) return; // espera os pedaços de ímã pararem
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    const gaussimetro = gaussimetroSelecionado();
    if (ima) {
      estado.imas = estado.imas.filter((i) => i !== ima);
      campoMudou();
    } else if (bussola) {
      estado.bussolas = estado.bussolas.filter((b) => b !== bussola);
    } else if (gaussimetro) {
      estado.gaussimetros = estado.gaussimetros.filter((g) => g !== gaussimetro);
      grafico.gaussimetroRemovido(gaussimetro.id);
    } else return;
    selecionar(null);
    atualizarControles();
    canvas.focus();
  }

  /** Seleciona um objeto ({ tipo, id }) ou nada (null). */
  function selecionar(selecao) {
    estado.selecao = selecao;
    painelMudouDeObjeto(selecao);
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    const gaussimetro = gaussimetroSelecionado();
    painelIma.hidden = !ima && !bussola && !gaussimetro;
    // mostra só os controles que valem para o objeto selecionado
    const corrente = ima && ehCorrente(ima.tipo);
    const vale = {
      girar: (!!ima && podeGirar(ima)) || !!gaussimetro,
      ima: !!ima && !corrente,
      quebrar: !!ima && !corrente,
      juntar: !!ima && !corrente && pedacosDoGrupo(estado.imas, ima).length > 1,
      corrente,
      voltas: corrente && !!TIPOS_CORRENTE[ima.tipo].voltas,
      'fio-deitado': !!ima && ima.tipo === 'fioDeitado',
      solenoide: corrente && ima.tipo === 'solenoide',
      gaussimetro: !!gaussimetro,
    };
    for (const el of controlesDoPainel) el.hidden = !vale[el.dataset.para];
    pedirDesenho();
    grafico?.redesenhar(); // o gráfico mostra o gaussímetro selecionado
    nomeIma.removeAttribute('title');
    if (ima) {
      const iguais = estado.imas.filter((i) => i.tipo === ima.tipo);
      const numero = iguais.length > 1 ? ` ${iguais.indexOf(ima) + 1}` : '';
      nomeIma.textContent = ehPedaco(ima) ? nomeDoPedaco(ima) : `${nomeDaFonte(ima)}${numero}`;
      if (corrente) {
        const v = TIPOS_CORRENTE[ima.tipo].voltas;
        if (v) {
          entradaVoltas.min = String(v.min);
          entradaVoltas.max = String(v.max);
          entradaVoltas.value = String(ima.voltas);
        }
        entradaCorrente.value = String(ima.corrente);
        if (ima.tipo === 'fioDeitado') {
          entradaComprimento.value = String(Math.round(ima.comprimento * 100));
          entradaAltura.value = String(Math.round(ima.altura * 1000) / 10);
        }
        mostrarValoresCorrente(ima);
      } else {
        $('[data-acao="fixar"]').setAttribute('aria-pressed', String(!!ima.fixo));
        entradaForca.value = String(ima.momento);
        saidaForca.textContent = `${formatoMomento.format(ima.momento)} A·m²`;
        atualizarBotaoQuebrar(ima);
      }
    } else if (bussola) {
      const numero = estado.bussolas.length > 1 ? ` ${estado.bussolas.indexOf(bussola) + 1}` : '';
      nomeIma.textContent = `Bússola${numero}`;
    } else if (gaussimetro) {
      nomeIma.textContent = nomeGaussimetro(gaussimetro);
      marcarUnidade(gaussimetro);
    }
    posicionarPainel();
  }

  /** Textos dos controles de uma fonte de corrente. */
  function mostrarValoresCorrente(obj) {
    saidaCorrente.textContent = `${formatoForca.format(obj.corrente)} A`;
    saidaVoltas.textContent = String(obj.voltas);
    if (obj.tipo === 'solenoide') {
      saidaPorMetro.textContent = `${SOLENOIDE.comprimento * 100} cm de comprimento: n = ${formatoInteiro.format(voltasPorMetro(obj))} voltas por metro`;
    }
    if (obj.tipo === 'fioDeitado') {
      saidaComprimento.textContent = `${formatoInteiro.format(obj.comprimento * 100)} cm`;
      saidaAltura.textContent = `${formatoForca.format(obj.altura * 100)} cm`;
    }
    if (obj.tipo === 'fio') {
      nomeIma.textContent = `${nomeIma.textContent.replace(/ [⊙⊗]$/, '')} ${obj.sentido > 0 ? '⊙' : '⊗'}`;
      nomeIma.title = obj.sentido > 0 ? 'Corrente saindo da tela' : 'Corrente entrando na tela';
    } else {
      nomeIma.removeAttribute('title');
    }
  }

  // ---- Quebrar o ímã, juntar os pedaços e ver por dentro ----
  /**
   * Botões de corte do ímã selecionado: só os que valem para ele, cada um
   * com um ícone do ímã e a linha tracejada do corte.
   */
  function atualizarBotaoQuebrar(ima) {
    const validos = cortesDoIma(ima);
    for (const botao of botoesCorte) {
      const corte = botao.dataset.corte;
      botao.hidden = !validos.includes(corte);
      if (botao.hidden) continue;
      const { pode, motivo } = podeCortar(ima, corte, estado.imas.length);
      botao.disabled = !pode || !!transicao;
      const nome = motivo ? `${CORTES[corte].rotulo} (${motivo})` : CORTES[corte].rotulo;
      botao.dataset.dica = nome;
      botao.setAttribute('aria-label', nome);
      desenharIconeDoCorte(botao.querySelector('canvas'), ima, corte);
    }
  }

  /** Mostra (ou esconde, com null) a linha do corte sobre o ímã. */
  function mostrarPreviaCorte(corte) {
    if (previaCorte === corte) return;
    previaCorte = corte;
    pedirDesenho();
  }

  /**
   * Aviso sobre o ímã (embaixo da tela, acima do gráfico e, no celular, da
   * faixa de controles). Fecha sozinho depois de alguns segundos (mais
   * tempo para textos longos; o relógio para enquanto o mouse está em
   * cima) ou ao tocar fora dele.
   */
  let tempoAviso = 0;
  function mostrarAviso(texto, tipo) {
    textoAvisoIma.textContent = texto;
    avisoIma.dataset.tipo = tipo;
    avisoIma.hidden = false;
    posicionarAviso();
    agendarFimDoAviso(Math.min(12000, 4000 + 30 * texto.length));
  }

  function posicionarAviso() {
    if (avisoIma.hidden) return;
    let base = grafico?.visivel ? painelGrafico.offsetHeight + 8 : 0;
    if (noCelular() && !painelIma.hidden) base = painelIma.offsetTop > 0 ? altura - painelIma.offsetTop : base;
    avisoIma.style.bottom = base ? `${base + 8}px` : '';
  }

  function agendarFimDoAviso(ms) {
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(esconderAviso, ms);
  }

  function esconderAviso() {
    clearTimeout(tempoAviso);
    avisoIma.hidden = true;
  }

  avisoIma.addEventListener('pointerenter', () => clearTimeout(tempoAviso));
  avisoIma.addEventListener('pointerleave', () => !avisoIma.hidden && agendarFimDoAviso(3000));
  avisoIma.addEventListener('focusin', () => clearTimeout(tempoAviso));

  // ---- Painel do objeto selecionado: compacto, perto do objeto ----
  // celular em pé ou deitado (as mesmas consultas do CSS)
  const noCelular = ehCelular;
  const painelTopo = $('.painel-topo');
  const botaoRecolher = $('[data-acao="recolher-painel"]');
  const dicaIcone = $('.dica-icone');
  let painelManual = null; // { x, y } (px): onde o usuário pôs o painel arrastando
  let arrastoPainel = null;
  let ladoPainel = 'acima';
  let selecaoDoPainel = '';
  let ultimaPosicaoPainel = '';

  const limitar = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  const sobreposicao = (a, b) =>
    Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

  /** Pontos (px) do contorno de um ímã ou de uma fonte de corrente. */
  function contornoNaTela(obj) {
    let local;
    if (obj.tipo === 'fio') {
      const r = Math.max(FIO.raio, 8 / escala);
      local = [{ x: -r, y: -r }, { x: r, y: r }];
    } else if (obj.tipo === 'fioDeitado') {
      const a = obj.comprimento / 2;
      const b = 10 / escala;
      local = [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b }];
    } else if (obj.tipo === 'espira') {
      const a = ESPIRA.raio + ESPIRA.raioFio;
      const b = ESPIRA.raioFio;
      local = [{ x: -b, y: -a }, { x: b, y: -a }, { x: b, y: a }, { x: -b, y: a }];
    } else if (obj.tipo === 'solenoide') {
      const a = SOLENOIDE.comprimento / 2;
      const b = SOLENOIDE.raio + SOLENOIDE.espessura / 2;
      local = [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b }];
    } else {
      local = contornoLocal(obj, 0);
    }
    const c = Math.cos(obj.angulo ?? 0);
    const s = Math.sin(obj.angulo ?? 0);
    return local.map((p) => paraTela(obj.x + p.x * c - p.y * s, obj.y + p.x * s + p.y * c));
  }

  /** Caixa (px) do objeto selecionado, com suas alças: o painel não a cobre. */
  function caixaDoSelecionado() {
    const c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const incluir = (x, y, r = 0) => {
      c.x0 = Math.min(c.x0, x - r);
      c.y0 = Math.min(c.y0, y - r);
      c.x1 = Math.max(c.x1, x + r);
      c.y1 = Math.max(c.y1, y + r);
    };
    const ima = selecionado();
    const bussola = bussolaSelecionada();
    const g = gaussimetroSelecionado();
    if (ima) {
      // o contorno de verdade (girado), não o círculo que envolve o objeto
      for (const p of contornoNaTela(ima)) incluir(p.x, p.y, 6);
      if (podeGirar(ima)) {
        const a = alcaIma(ima);
        incluir(a.x, a.y, 14);
      }
    } else if (bussola) {
      const q = paraTela(bussola.x, bussola.y);
      incluir(q.x, q.y, raioBussola(bussola) + 6);
    } else if (g) {
      const a = paraTela(g.x, g.y);
      incluir(a.x, a.y, 12);
      const e = fimDoCabo(g);
      incluir(e.x, e.y, 10);
      if (g.mx !== undefined) {
        const k = caixaMostrador(g);
        incluir(k.x, k.y, 6);
        incluir(k.x + k.w, k.y + k.h, 6);
      }
    }
    return Number.isFinite(c.x0 + c.x1 + c.y0 + c.y1) ? c : null;
  }

  /**
   * No computador, o painel fica logo acima (ou abaixo, ou ao lado) do
   * objeto, sem cobri-lo, ou onde o usuário o arrastou. No celular, é uma
   * faixa na parte de baixo da tela (só o CSS).
   */
  function posicionarPainel() {
    if (painelIma.hidden) return;
    if (noCelular()) {
      painelIma.classList.remove('afastado');
      painelIma.style.left = '';
      painelIma.style.top = '';
      painelIma.style.bottom = grafico?.visivel ? `${painelGrafico.offsetHeight + 8}px` : '';
      ultimaPosicaoPainel = '';
      posicionarAviso();
      return;
    }
    painelIma.style.bottom = '';
    const w = painelIma.offsetWidth;
    const h = painelIma.offsetHeight;
    const m = 4;
    const encaixar = (x, y) => ({ x: limitar(x, m, largura - w - m), y: limitar(y, m, altura - h - m) });
    const obj = caixaDoSelecionado();
    let pos;
    if (painelManual) {
      pos = encaixar(painelManual.x, painelManual.y);
    } else if (obj) {
      const cx = (obj.x0 + obj.x1) / 2;
      const cy = (obj.y0 + obj.y1) / 2;
      const folga = 8;
      const candidatos = {
        acima: [cx - w / 2, obj.y0 - folga - h],
        abaixo: [cx - w / 2, obj.y1 + folga],
        direita: [obj.x1 + folga, cy - h / 2],
        esquerda: [obj.x0 - folga - w, cy - h / 2],
      };
      // a barra de botões da mesa (no canto de cima) também fica livre
      const mesa = {
        x0: barraMesa.offsetLeft,
        y0: barraMesa.offsetTop,
        x1: barraMesa.offsetLeft + barraMesa.offsetWidth,
        y1: barraMesa.offsetTop + barraMesa.offsetHeight,
      };
      const lados = [ladoPainel, ...Object.keys(candidatos).filter((l) => l !== ladoPainel)];
      let melhor = null;
      for (const lado of lados) {
        const p = encaixar(...candidatos[lado]);
        const r = { x0: p.x, y0: p.y, x1: p.x + w, y1: p.y + h };
        const custo = 10 * sobreposicao(r, obj) + sobreposicao(r, mesa);
        if (!melhor || custo < melhor.custo) melhor = { lado, p, custo };
        if (custo === 0) break; // o lado de antes continua bom: não pula de lado
      }
      ladoPainel = melhor.lado;
      pos = melhor.p;
    } else {
      pos = encaixar(m, m);
    }
    const x = Math.round(pos.x);
    const y = Math.round(pos.y);
    if (`${x},${y}` !== ultimaPosicaoPainel) {
      painelIma.style.left = `${x}px`;
      painelIma.style.top = `${y}px`;
      ultimaPosicaoPainel = `${x},${y}`;
    }
    // arrastando o objeto por baixo do painel: o painel fica quase transparente
    const r = { x0: x, y0: y, x1: x + w, y1: y + h };
    painelIma.classList.toggle('afastado', !!arrasto && !!obj && sobreposicao(r, obj) > 0);
  }

  /** Chamado ao mudar a seleção. */
  function painelMudouDeObjeto(selecao) {
    esconderDica();
    const chave = selecao ? `${selecao.tipo}:${selecao.id}` : '';
    if (chave === selecaoDoPainel) return;
    selecaoDoPainel = chave;
    ladoPainel = 'acima';
    if (!selecao) painelManual = null; // fechou: da próxima vez, volta para perto do objeto
  }

  // arrastar o painel pela barra de título (no computador)
  painelTopo.addEventListener('pointerdown', (ev) => {
    if (noCelular() || ev.button > 0 || ev.target.closest('button')) return;
    const p = painelIma.getBoundingClientRect();
    arrastoPainel = { id: ev.pointerId, dx: ev.clientX - p.left, dy: ev.clientY - p.top };
    painelTopo.setPointerCapture(ev.pointerId);
    painelIma.classList.add('movendo');
    ev.preventDefault();
  });
  painelTopo.addEventListener('pointermove', (ev) => {
    if (!arrastoPainel || ev.pointerId !== arrastoPainel.id) return;
    const a = canvas.getBoundingClientRect();
    painelManual = { x: ev.clientX - a.left - arrastoPainel.dx, y: ev.clientY - a.top - arrastoPainel.dy };
    posicionarPainel();
  });
  const soltarPainel = (ev) => {
    if (!arrastoPainel || ev.pointerId !== arrastoPainel.id) return;
    arrastoPainel = null;
    painelIma.classList.remove('movendo');
  };
  painelTopo.addEventListener('pointerup', soltarPainel);
  painelTopo.addEventListener('pointercancel', soltarPainel);

  // no celular, a faixa de controles pode ser recolhida
  function recolherPainel(recolher) {
    painelIma.classList.toggle('recolhido', recolher);
    botaoRecolher.setAttribute('aria-expanded', String(!recolher));
    const nome = recolher ? 'Mostrar os controles' : 'Recolher os controles';
    botaoRecolher.setAttribute('aria-label', nome);
    botaoRecolher.dataset.dica = nome;
    botaoRecolher.textContent = recolher ? '▴' : '▾';
    posicionarPainel();
  }

  // ---- Dicas dos ícones: mouse em cima, foco pelo teclado ou toque longo ----
  let tempoDica = 0;
  let toqueLongo = null;
  let cliqueSuprimido = false;
  let botaoDaDica = null;

  /** O botão com dica sob o ponteiro (botões desativados não recebem eventos). */
  function botaoSob(ev) {
    const direto = ev.target.closest?.('[data-dica]');
    if (direto && painelIma.contains(direto)) return direto;
    for (const b of painelIma.querySelectorAll('[data-dica]')) {
      const r = b.getBoundingClientRect();
      if (r.width && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) return b;
    }
    return null;
  }

  function mostrarDica(botao) {
    clearTimeout(tempoDica);
    botaoDaDica = botao;
    dicaIcone.textContent = botao.dataset.dica;
    dicaIcone.hidden = false;
    const a = canvas.getBoundingClientRect();
    const r = botao.getBoundingClientRect();
    const w = dicaIcone.offsetWidth;
    const h = dicaIcone.offsetHeight;
    const x = limitar(r.left + r.width / 2 - a.left - w / 2, 4, a.width - w - 4);
    let y = r.top - a.top - h - 6;
    if (y < 4) y = r.bottom - a.top + 6;
    dicaIcone.style.left = `${Math.round(x)}px`;
    dicaIcone.style.top = `${Math.round(y)}px`;
  }

  function esconderDica() {
    clearTimeout(tempoDica);
    botaoDaDica = null;
    dicaIcone.hidden = true;
  }

  painelIma.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse' || arrastoPainel) return;
    const b = botaoSob(ev);
    if (b === botaoDaDica) return;
    esconderDica();
    if (!b) return;
    botaoDaDica = b;
    tempoDica = setTimeout(() => mostrarDica(b), 350);
  });
  painelIma.addEventListener('pointerleave', (ev) => ev.pointerType === 'mouse' && esconderDica());
  painelIma.addEventListener('focusin', (ev) => {
    if (ev.target.matches?.('[data-dica]:focus-visible')) mostrarDica(ev.target);
  });
  painelIma.addEventListener('focusout', esconderDica);
  painelIma.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse') {
      esconderDica();
      return;
    }
    const b = botaoSob(ev);
    if (!b) return;
    toqueLongo = {
      x: ev.clientX,
      y: ev.clientY,
      tempo: setTimeout(() => {
        mostrarDica(b);
        cliqueSuprimido = !b.disabled; // o toque longo só mostra o nome
        tempoDica = setTimeout(esconderDica, 2500);
      }, 500),
    };
  });
  const fimDoToque = () => {
    if (toqueLongo) clearTimeout(toqueLongo.tempo);
    toqueLongo = null;
  };
  painelIma.addEventListener('pointermove', (ev) => {
    if (toqueLongo && Math.hypot(ev.clientX - toqueLongo.x, ev.clientY - toqueLongo.y) > 10) fimDoToque();
  });
  painelIma.addEventListener('pointerup', fimDoToque);
  painelIma.addEventListener('pointercancel', fimDoToque);
  painelIma.addEventListener('contextmenu', (ev) => {
    if (ev.target.closest('button')) ev.preventDefault(); // o toque longo não abre o menu do navegador
  });
  painelIma.addEventListener(
    'click',
    (ev) => {
      if (!cliqueSuprimido) return;
      cliqueSuprimido = false;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true,
  );

  /**
   * Move objetos até as posições `alvos` ({ x, y, angulo }), com uma
   * animação curta, e depois chama `aoTerminar`.
   */
  function animarPara(itens, duracao, aoTerminar) {
    for (const it of itens) it.de = { x: it.obj.x, y: it.obj.y, angulo: it.obj.angulo };
    transicao = { t0: performance.now(), duracao: reduzirMovimento ? 0 : duracao, itens, aoTerminar };
    requestAnimationFrame(quadroTransicao);
  }

  function quadroTransicao(agora) {
    if (desmontado || !transicao) return;
    const { t0, duracao, itens } = transicao;
    const k = duracao > 0 ? Math.min(1, Math.max(0, (agora - t0) / (duracao * 1000))) : 1;
    const e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; // começa e termina devagar
    for (const { obj, de, para } of itens) {
      obj.x = de.x + (para.x - de.x) * e;
      obj.y = de.y + (para.y - de.y) * e;
      const giro = Math.atan2(Math.sin(para.angulo - de.angulo), Math.cos(para.angulo - de.angulo));
      obj.angulo = de.angulo + giro * e;
    }
    campoMudou();
    if (k < 1) {
      pedirDesenho();
      requestAnimationFrame(quadroTransicao);
      return;
    }
    const fim = transicao.aoTerminar;
    transicao = null;
    fim?.();
    limitarPosicoes();
    campoMudou();
    selecionar(estado.selecao); // atualiza os botões do painel
    atualizarControles();
    pedirDesenho();
  }

  function quebrarSelecionado(corte) {
    const ima = selecionado();
    if (transicao || !podeCortar(ima, corte, estado.imas.length).pode) return;
    const { pedacos, afastar, mensagem } = quebrar(ima, corte, novoIdDeFonte);
    // já nascem separados, sem sobreposição
    separarComFolga(pedacos, afastar, undefined, (a, b) => contatosEntre(a, b).length > 0);
    previaCorte = null;
    const i = estado.imas.indexOf(ima);
    estado.imas.splice(i, 1, ...pedacos);
    // fica selecionado o primeiro pedaço (pode ser quebrado de novo)
    selecionar({ tipo: 'ima', id: pedacos[0].id });
    campoMudou();
    mostrarAviso(mensagem, 'quebrar');
    animarPara(
      pedacos.map((obj, k) => ({ obj, para: afastar[k] })),
      DURACAO_AFASTAR,
    );
    atualizarBotaoQuebrar(pedacos[0]);
  }

  function juntarSelecionado() {
    const ancora = selecionado();
    if (transicao || !ancora) return;
    const pedacos = pedacosDoGrupo(estado.imas, ancora);
    if (pedacos.length < 2) return;
    const { alvos } = posicoesParaJuntar(pedacos, ancora);
    for (const b of botoesCorte) b.disabled = true;
    animarPara(
      pedacos.filter((p) => p !== ancora).map((obj) => ({ obj, para: alvos.get(obj) })),
      DURACAO_JUNTAR,
      () => {
        const unido = unirPedacos(pedacos, ancora, novoIdDeFonte());
        if (!unido) return; // faltam pedaços: ficam encaixados, mas separados
        const primeiro = Math.min(...pedacos.map((p) => estado.imas.indexOf(p)));
        estado.imas = estado.imas.filter((i) => !pedacos.includes(i));
        estado.imas.splice(primeiro, 0, unido);
        estado.selecao = { tipo: 'ima', id: unido.id };
        if (avisoIma.dataset.tipo === 'quebrar') esconderAviso();
      },
    );
  }

  // ---- Interação entre ímãs (mesa lisa vista de cima) ----
  /** Campo das fontes de corrente (fixas), ou null se não há nenhuma. */
  function campoDasCorrentes() {
    const correntes = estado.imas.filter((o) => ehCorrente(o.tipo));
    if (!correntes.length) return null;
    const f = montarFontes(correntes);
    return (x, y) => campoTotal(f, x, y);
  }

  /** Forças e torques de agora (calculados de novo se algo mudou). */
  function forcasDeAgora() {
    forcasAtuais ??= calcularForcas(estado.imas, campoDasCorrentes());
    return forcasAtuais;
  }

  /** Ímãs que não se movem: fixados, ou na mão de quem arrasta. */
  function imasPresos() {
    const presos = new Set(estado.imas.filter((i) => i.fixo));
    if (arrasto?.ima) presos.add(arrasto.ima);
    return presos;
  }

  /** Começa (ou continua) a simulação da mesa, se ela estiver ligada. */
  function acordarMesa() {
    quietoDesde = 0;
    if (mesaRodando || desmontado || !estado.interacao || estado.pausado) return;
    if (estado.imas.filter(ehImaMovel).length === 0) return;
    mesaRodando = true;
    ultimoPassoMesa = performance.now();
    requestAnimationFrame(quadroMesa);
  }

  function quadroMesa(agora) {
    if (desmontado || !estado.interacao || estado.pausado) {
      mesaRodando = false;
      pedirDesenho();
      return;
    }
    if (!ritmo.deveDesenhar(agora)) {
      // celular lento: pula este quadro (o próximo passo cobre o tempo todo)
      requestAnimationFrame(quadroMesa);
      return;
    }
    // limita o passo (por exemplo, ao voltar de outra aba do navegador)
    const dt = Math.min(0.05, Math.max(0, (agora - ultimoPassoMesa) / 1000)) * (estado.camaraLenta ? 0.2 : 1);
    ultimoPassoMesa = agora;
    if (transicao) {
      // pedaços de ímã se movendo sozinhos (quebrar, juntar): espera
      requestAnimationFrame(quadroMesa);
      return;
    }
    const v = vistaBase(); // os ímãs ficam no mundo todo, mesmo com zoom
    const r = passoMesa(estado.imas, movimento, dt, {
      presos: imasPresos(),
      campoExterno: campoDasCorrentes(),
      limites: v,
    });
    invalidarCampo();
    forcasAtuais = r.forcas;
    avisarPares(r.forcas.pares, agora);
    camadaValida = false;
    if (!animando) desenhar();
    // tudo parado por um instante (e ninguém arrastando): a simulação dorme
    if (!r.movendo && !arrasto) {
      quietoDesde ||= agora;
      if (agora - quietoDesde > 300) {
        mesaRodando = false;
        pedirDesenho();
        return;
      }
    } else quietoDesde = 0;
    requestAnimationFrame(quadroMesa);
  }

  /** "Polos opostos se atraem" / "Polos iguais se repelem", uma vez por par. */
  function avisarPares(pares, agora) {
    let melhor = null;
    for (const par of pares) {
      const chave = `${par.a.id}-${par.b.id}`;
      const f = Math.hypot(par.fx, par.fy);
      if (f < FORCA_DO_AVISO / 2) paresAvisados.delete(chave); // se afastaram: pode avisar de novo
      if (f < FORCA_DO_AVISO || (par.a.fixo && par.b.fixo)) continue;
      const tipo = par.radial > 0 ? 'repele' : 'atrai';
      if (paresAvisados.get(chave) === tipo) continue;
      if (!melhor || f > melhor.f) melhor = { par, chave, tipo, f };
    }
    if (!melhor || agora - ultimoAvisoPar < 2000) return;
    // não cobre outro aviso (o do corte, o dos domínios)
    if (!avisoIma.hidden && avisoIma.dataset.tipo !== 'interacao') return;
    paresAvisados.set(melhor.chave, melhor.tipo);
    ultimoAvisoPar = agora;
    mostrarAviso(mensagemDoPar(melhor.par), 'interacao');
    clearTimeout(relogioAviso);
    relogioAviso = setTimeout(() => {
      if (avisoIma.dataset.tipo === 'interacao') esconderAviso();
    }, 3500);
  }

  /** Setas de força, arcos de torque e alfinetes dos ímãs fixados. */
  function desenharForcasDosImas() {
    const mostrar = estado.interacao && estado.mostrarForcas && !transicao;
    const forcas = mostrar ? forcasDeAgora().porIma : null;
    for (const ima of estado.imas) {
      if (!ehImaMovel(ima)) continue;
      const c = centroDeMassa(ima);
      const p = paraTela(c.x, c.y);
      if (forcas?.has(ima)) {
        const f = forcas.get(ima);
        desenharForcaIma(ctx, p, f.fx, f.fy, f.tau);
      }
      if (ima.fixo) desenharAlfinete(ctx, p);
    }
  }

  function alternarFixar() {
    const ima = selecionado();
    if (!ima || !ehImaMovel(ima)) return;
    ima.fixo = !ima.fixo;
    movimento.delete(ima.id);
    acordarMesa();
  }

  function alternarVerDentro() {
    estado.verDentro = !estado.verDentro;
    if (estado.verDentro) mostrarAviso(TEXTO_DOMINIOS, 'dominios');
    else if (avisoIma.dataset.tipo === 'dominios') esconderAviso();
  }

  function girar(sentido) {
    const passo = Math.PI / 12; // 15°
    const sel = selecionado();
    const gaussimetro = gaussimetroSelecionado();
    if (sel && podeGirar(sel)) {
      sel.angulo = Math.round(sel.angulo / passo + sentido) * passo;
      campoMudou();
    } else if (gaussimetro) {
      gaussimetro.angulo = Math.round(gaussimetro.angulo / passo + sentido) * passo;
    } else return;
    pedirDesenho();
  }

  // ---- Linha de medida (B × distância) ----
  /** Centro de um ímã ou corrente perto do ponto, para encaixar a ponta da
   *  linha: medir a partir do centro mostra bem a lei B ∝ 1/r³. */
  function encaixarNoCentro(m, alcancePx = 16) {
    const p = paraTela(m.x, m.y);
    for (const o of estado.imas) {
      const c = paraTela(o.x, o.y);
      if (Math.hypot(c.x - p.x, c.y - p.y) <= alcancePx) return { x: o.x, y: o.y, encaixou: true };
    }
    return { x: m.x, y: m.y, encaixou: false };
  }

  function linhaMudou() {
    camadaValida = false;
    grafico.linhaMudou();
  }

  function medirLinha() {
    const l = estado.linhaMedida;
    if (!l) return null;
    return medirAoLongoDaLinha(estado.imas, l.a, l.b, { terra: terraNaMedida() });
  }

  function ativarFerramentaLinha(ativa) {
    ferramentaLinha = ativa;
    avisoFerramenta.hidden = !ativa;
    canvas.classList.toggle('mirando', ativa);
  }

  // ---- Interação por toque e mouse (Pointer Events) ----
  function posicaoPonteiro(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  /** O que está sob o ponteiro, em ordem de prioridade. */
  function alvoEm(p, alcance) {
    const m = paraMundoTela(p.x, p.y);
    // mostradores (por cima de tudo): botões ⓘ e de unidade, ou arrastar
    for (let i = estado.gaussimetros.length - 1; i >= 0; i--) {
      const g = estado.gaussimetros[i];
      if (!sobreMostrador(g, p.x, p.y)) continue;
      const k = caixaMostrador(g);
      const partes = partesDoMostrador(k.x, k.y, modoMostrador(g));
      const extra = alcance > 20 ? 4 : 2; // no toque, um pouco de folga
      if (partes.recolher) {
        // celular: o botão de recolher vale num círculo de 44 px
        const r = partes.recolher;
        if (Math.hypot(p.x - r.x, p.y - r.y) <= Math.max(22, r.r + extra)) return { tipo: 'recolher-mostrador', gaussimetro: g };
        return { tipo: 'mostrador', gaussimetro: g };
      }
      if (Math.hypot(p.x - partes.info.x, p.y - partes.info.y) <= partes.info.r + extra) {
        return { tipo: 'info', gaussimetro: g };
      }
      for (const b of partes.unidades) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - extra && p.y <= b.y + b.h + extra) {
          return { tipo: 'unidade', gaussimetro: g, unidade: b.unidade };
        }
      }
      const e = partes.eixos;
      if (p.x >= e.x && p.x <= e.x + e.w && p.y >= e.y - extra && p.y <= e.y + e.h + extra) {
        return { tipo: 'eixos', gaussimetro: g };
      }
      return { tipo: 'mostrador', gaussimetro: g };
    }
    const gSel = gaussimetroSelecionado();
    if (gSel) {
      const { alca } = alcaSonda(gSel);
      if (Math.hypot(p.x - alca.x, p.y - alca.y) <= alcance) return { tipo: 'girar-sonda', gaussimetro: gSel };
    }
    for (let i = estado.gaussimetros.length - 1; i >= 0; i--) {
      const g = estado.gaussimetros[i];
      if (sobreSonda(g, p.x, p.y, alcance > 20 ? 10 : 6)) return { tipo: 'sonda', gaussimetro: g };
    }
    if (estado.linhaMedida) {
      for (const ponta of ['b', 'a']) {
        const q = paraTela(estado.linhaMedida[ponta].x, estado.linhaMedida[ponta].y);
        if (Math.hypot(p.x - q.x, p.y - q.y) <= Math.max(alcance, 12)) return { tipo: 'ponta-linha', ponta };
      }
    }
    // o fio deitado passa por cima das bússolas: é tocado antes delas
    const selDeitado = selecionado()?.tipo === 'fioDeitado' ? selecionado() : null;
    if (selDeitado) {
      const a = alcaIma(selDeitado);
      if (Math.hypot(p.x - a.x, p.y - a.y) <= alcance) return { tipo: 'girar-ima', ima: selDeitado };
    }
    for (let i = estado.imas.length - 1; i >= 0; i--) {
      const ima = estado.imas[i];
      if (ima.tipo === 'fioDeitado' && sobreAFonte(ima, m.x, m.y, Math.min(alcance, 14) / escala)) return { tipo: 'ima', ima };
    }
    for (let i = estado.bussolas.length - 1; i >= 0; i--) {
      const b = estado.bussolas[i];
      const c = paraTela(b.x, b.y);
      if (Math.hypot(p.x - c.x, p.y - c.y) <= raioBussola(b) + 4) return { tipo: 'bussola', bussola: b };
    }
    const sel = selecionado();
    if (sel && podeGirar(sel)) {
      const a = alcaIma(sel);
      if (Math.hypot(p.x - a.x, p.y - a.y) <= alcance) return { tipo: 'girar-ima', ima: sel };
    }
    if (estado.regua.visivel) {
      const { alca } = alcaRegua();
      if (Math.hypot(p.x - alca.x, p.y - alca.y) <= alcance) return { tipo: 'girar-regua' };
      if (sobreRegua(p.x, p.y)) return { tipo: 'regua' };
    }
    // o ímã desenhado por último fica por cima
    for (let i = estado.imas.length - 1; i >= 0; i--) {
      const ima = estado.imas[i];
      if (sobreAFonte(ima, m.x, m.y, 8 / escala)) return { tipo: 'ima', ima };
    }
    return null;
  }

  // ---- Gestos de dois dedos (celular): pinça = zoom; girar sobre um ímã = girar o ímã ----
  /** Ímã que pode ser girado sob o ponto p (px), com folga para o dedo. */
  function imaGiravelEm(p) {
    const m = paraMundoTela(p.x, p.y);
    for (let i = estado.imas.length - 1; i >= 0; i--) {
      const ima = estado.imas[i];
      if (podeGirar(ima) && sobreAFonte(ima, m.x, m.y, 24 / escala)) return ima;
    }
    return null;
  }

  function iniciarGesto() {
    const [a, b] = [...toques.values()];
    const g = geometriaDosDedos(a, b);
    // girar: o primeiro dedo já arrastava um ímã, ou os dedos estão sobre um
    const ima =
      (arrasto?.tipo === 'ima' || arrasto?.tipo === 'girar-ima') && podeGirar(arrasto.ima)
        ? arrasto.ima
        : imaGiravelEm(a) ?? imaGiravelEm(b) ?? imaGiravelEm(g.meio);
    canvas.classList.remove('arrastando');
    if (ima) {
      selecionar({ tipo: 'ima', id: ima.id });
      gesto = { tipo: 'girar', ima, angulo0: g.angulo, anguloIma: ima.angulo };
      // o ímã fica "na mão" (não é empurrado pelos outros) enquanto gira
      arrasto = { tipo: 'gesto', ima, mudaCampo: true, id: null };
    } else {
      arrasto = null;
      gesto = { tipo: 'zoom', distancia0: g.distancia, zoom0: zoom, pontoMundo: paraMundoTela(g.meio.x, g.meio.y) };
    }
  }

  function moverGesto() {
    const [a, b] = [...toques.values()];
    const g = geometriaDosDedos(a, b);
    if (gesto.tipo === 'girar') {
      gesto.ima.angulo = anguloComEncaixe(gesto.anguloIma + diferencaDeAngulo(g.angulo, gesto.angulo0));
      campoMudou();
    } else {
      const r = zoomDaPinca({
        zoomInicial: gesto.zoom0,
        distanciaInicial: gesto.distancia0,
        distancia: g.distancia,
        pontoMundo: gesto.pontoMundo,
        meio: g.meio,
        escalaBase,
        largura,
        altura,
        max: ZOOM_MAXIMO,
      });
      mudarZoom(r.zoom, r.centro);
    }
    pedirDesenho();
  }

  function terminarGesto() {
    gesto = null;
    arrasto = null;
    acordarMesa();
    pedirDesenho(); // recalcula as linhas, se foram adiadas
  }

  /** Muda o zoom e o centro da vista (as linhas de campo são refeitas). */
  function mudarZoom(novoZoom, centro = centroVista) {
    zoom = Math.min(ZOOM_MAXIMO, Math.max(1, novoZoom));
    escala = escalaBase * zoom;
    centroVista = limitarCentro(centro, zoom, escalaBase, largura, altura);
    linhas = null;
    camadaValida = false;
    botaoZoom.hidden = zoom < 1.01;
    pedirDesenho();
  }

  function aoPressionarCanvas(ev) {
    if (ev.pointerType === 'touch') {
      if (ev.isPrimary) toques.clear(); // primeiro dedo de um toque novo (esquece dedos perdidos)
      toques.set(ev.pointerId, posicaoPonteiro(ev));
      if (toques.size === 2 && !ferramentaLinha && !transicao && !gesto) {
        canvas.setPointerCapture(ev.pointerId);
        iniciarGesto();
        ev.preventDefault();
        pedirDesenho();
        return;
      }
      if (toques.size > 2 || gesto) return;
    }
    aoPressionar(ev);
  }

  function aoMoverCanvas(ev) {
    if (ev.pointerType === 'touch' && toques.has(ev.pointerId)) {
      toques.set(ev.pointerId, posicaoPonteiro(ev));
      if (gesto) {
        if (toques.size >= 2) moverGesto();
        return;
      }
    }
    aoMover(ev);
  }

  function aoSoltarCanvas(ev) {
    toques.delete(ev.pointerId);
    if (gesto) {
      if (toques.size < 2) terminarGesto();
      return;
    }
    aoSoltar(ev);
  }

  function aoPressionar(ev) {
    fecharMenus();
    if (transicao) return; // pedaços de ímã se movendo sozinhos
    const p = posicaoPonteiro(ev);
    const m = paraMundoTela(p.x, p.y);
    if (ferramentaLinha) {
      // começa uma linha de medida nova (a ponta A encaixa no centro de um ímã)
      const { x, y } = encaixarNoCentro(m);
      estado.linhaMedida = { a: { x, y }, b: { x, y } };
      arrasto = { tipo: 'linha-nova', id: ev.pointerId };
      ativarFerramentaLinha(false);
    } else {
      const alvo = alvoEm(p, ev.pointerType === 'touch' ? 28 : 18);
      if (!alvo) {
        if (estado.selecao !== null) selecionar(null);
        // no celular, tocar fora (num lugar vazio) fecha as caixas de explicação
        if (noCelular()) fecharExplicacoes();
        return;
      }
      if (alvo.tipo === 'info' || alvo.tipo === 'unidade' || alvo.tipo === 'eixos' || alvo.tipo === 'recolher-mostrador') {
        // botões desenhados no mostrador: agem na hora, sem arrastar
        selecionar({ tipo: 'gaussimetro', id: alvo.gaussimetro.id });
        if (alvo.tipo === 'recolher-mostrador') {
          alvo.gaussimetro.recolhido = !alvo.gaussimetro.recolhido;
          limitarMostrador(alvo.gaussimetro);
          pedirDesenho();
        } else if (alvo.tipo === 'info') abrirInfo(TEXTO_GAUSSIMETRO);
        else if (alvo.tipo === 'eixos') mudarEixos(alvo.gaussimetro, alvo.gaussimetro.eixos === 'sonda' ? 'tela' : 'sonda');
        else mudarUnidade(alvo.gaussimetro, alvo.unidade);
        ev.preventDefault();
        return;
      }
      arrasto = { ...alvo, id: ev.pointerId };
      const deslocar = (obj, ox = obj.x, oy = obj.y) => {
        arrasto.dx = ox - m.x;
        arrasto.dy = oy - m.y;
      };
      if (alvo.tipo === 'sonda') {
        selecionar({ tipo: 'gaussimetro', id: alvo.gaussimetro.id });
        deslocar(alvo.gaussimetro);
      } else if (alvo.tipo === 'mostrador') {
        selecionar({ tipo: 'gaussimetro', id: alvo.gaussimetro.id });
        deslocar(alvo.gaussimetro, alvo.gaussimetro.mx, alvo.gaussimetro.my);
      } else if (alvo.tipo === 'bussola') {
        selecionar({ tipo: 'bussola', id: alvo.bussola.id });
        deslocar(alvo.bussola);
      } else if (alvo.tipo === 'ima') {
        selecionar({ tipo: 'ima', id: alvo.ima.id });
        deslocar(alvo.ima);
        arrasto.mudaCampo = true;
      } else if (alvo.tipo === 'girar-ima') {
        arrasto.mudaCampo = true;
      } else if (alvo.tipo === 'regua') {
        deslocar(estado.regua);
      } else if (alvo.tipo === 'ponta-linha') {
        deslocar(estado.linhaMedida[alvo.ponta]);
      }
    }
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add('arrastando');
    ev.preventDefault(); // (isso impede o foco automático: focamos à mão)
    canvas.focus({ preventScroll: true }); // para as teclas valerem logo
    pedirDesenho();
  }

  /** Ângulo com "ímã" nos múltiplos de 45°, para posições exatas. */
  function anguloComEncaixe(ang) {
    const passo = Math.PI / 4;
    const proximo = Math.round(ang / passo) * passo;
    return Math.abs(ang - proximo) < 0.06 ? proximo : ang;
  }

  /** Ponta da linha de medida, com o ângulo encaixado nos múltiplos de 45°. */
  function pontaComEncaixe(de, m) {
    const d = Math.hypot(m.x - de.x, m.y - de.y);
    const ang = anguloComEncaixe(Math.atan2(m.y - de.y, m.x - de.x));
    return { x: de.x + d * Math.cos(ang), y: de.y + d * Math.sin(ang) };
  }

  function aoMover(ev) {
    if (!arrasto) {
      atualizarCursor(ev);
      return;
    }
    if (ev.pointerId !== arrasto.id) return;
    const p = posicaoPonteiro(ev);
    const m = paraMundoTela(p.x, p.y);
    const mover = (obj) => {
      obj.x = m.x + arrasto.dx;
      obj.y = m.y + arrasto.dy;
    };
    if (arrasto.tipo === 'sonda') {
      mover(arrasto.gaussimetro);
    } else if (arrasto.tipo === 'mostrador') {
      arrasto.gaussimetro.mx = m.x + arrasto.dx;
      arrasto.gaussimetro.my = m.y + arrasto.dy;
    } else if (arrasto.tipo === 'girar-sonda') {
      const g = arrasto.gaussimetro;
      const s = paraTela(g.x, g.y);
      // a ponta da sonda aponta para o ponteiro
      g.angulo = anguloComEncaixe(Math.atan2(p.x - s.x, -(p.y - s.y)));
    } else if (arrasto.tipo === 'bussola') {
      mover(arrasto.bussola);
    } else if (arrasto.tipo === 'ima') {
      mover(arrasto.ima);
      campoMudou();
    } else if (arrasto.tipo === 'girar-ima') {
      const ima = arrasto.ima;
      ima.angulo = anguloComEncaixe(Math.atan2(m.y - ima.y, m.x - ima.x));
      campoMudou();
    } else if (arrasto.tipo === 'regua') {
      mover(estado.regua);
    } else if (arrasto.tipo === 'girar-regua') {
      estado.regua.angulo = anguloComEncaixe(
        Math.atan2(m.y - estado.regua.y, m.x - estado.regua.x),
      );
    } else if (arrasto.tipo === 'linha-nova') {
      estado.linhaMedida.b = pontaComEncaixe(estado.linhaMedida.a, m);
      linhaMudou();
    } else if (arrasto.tipo === 'ponta-linha') {
      const l = estado.linhaMedida;
      const outra = arrasto.ponta === 'a' ? l.b : l.a;
      const alvo = encaixarNoCentro({ x: m.x + arrasto.dx, y: m.y + arrasto.dy });
      l[arrasto.ponta] = alvo.encaixou ? { x: alvo.x, y: alvo.y } : pontaComEncaixe(outra, alvo);
      linhaMudou();
    }
    limitarPosicoes();
    pedirDesenho();
  }

  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    if (arrasto.tipo === 'linha-nova') {
      const { a, b } = estado.linhaMedida;
      if (Math.hypot(b.x - a.x, b.y - a.y) < 0.01) {
        // linha curta demais (só um toque): desiste
        estado.linhaMedida = null;
      } else grafico.mostrar('distancia');
      linhaMudou();
      atualizarControles();
    }
    arrasto = null;
    canvas.classList.remove('arrastando');
    acordarMesa(); // o ímã solto passa a sofrer as forças
    pedirDesenho(); // recalcula as linhas, se foram adiadas
  }

  function atualizarCursor(ev) {
    if (ev.pointerType !== 'mouse') return;
    canvas.classList.toggle('arrastavel', !ferramentaLinha && alvoEm(posicaoPonteiro(ev), 18) !== null);
  }

  function aoTeclar(ev) {
    const sel = selecionado();
    const objeto = sel ?? bussolaSelecionada() ?? gaussimetroSelecionado();
    const passo = 0.005; // 5 mm
    const mapa = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] };
    if (ev.key === 'Escape') {
      selecionar(null);
    } else if (!objeto && mapa[ev.key]) {
      // sem nada selecionado, as setas escolhem o primeiro ímã
      if (!estado.imas.length) return;
      selecionar({ tipo: 'ima', id: estado.imas[0].id });
    } else if (objeto && mapa[ev.key]) {
      objeto.x += mapa[ev.key][0];
      objeto.y += mapa[ev.key][1];
      if (sel) campoMudou();
    } else if (objeto && (ev.key === 'q' || ev.key === 'Q')) {
      girar(-1);
    } else if (objeto && (ev.key === 'e' || ev.key === 'E')) {
      girar(1);
    } else if (objeto && (ev.key === 'Delete' || ev.key === 'Backspace')) {
      removerSelecionado();
    } else {
      return;
    }
    ev.preventDefault();
    limitarPosicoes();
    pedirDesenho();
  }

  // ---- Menus ----
  function fecharMenus(exceto = null) {
    for (const b of botoesMenu) {
      if (b === exceto) continue;
      b.setAttribute('aria-expanded', 'false');
      $(`#${b.getAttribute('aria-controls')}`).hidden = true;
    }
  }

  function alternarMenu(botao) {
    const abrir = botao.getAttribute('aria-expanded') !== 'true';
    fecharMenus(botao);
    botao.setAttribute('aria-expanded', String(abrir));
    $(`#${botao.getAttribute('aria-controls')}`).hidden = !abrir;
    if (abrir) atualizarControles();
  }

  /** Fecha os menus ao tocar fora deles. */
  /** Fecha as caixas de explicação (painéis de cálculo e de forças, aviso). */
  function fecharExplicacoes() {
    fecharCalculo();
    fecharForcas();
    esconderAviso();
  }

  function aoTocarFora(ev) {
    // no celular, tocar fora de uma caixa de explicação a fecha (o canvas
    // trata o toque: num objeto, a caixa continua aberta para acompanhá-lo)
    if (
      noCelular() &&
      ev.target !== canvas &&
      !ev.target.closest?.('.painel-calculo, .janela-info, [data-acao="calculo"], [data-acao="info-forcas"], .painel-grafico')
    ) {
      fecharCalculo();
      fecharForcas();
    }
    if (!ev.target.closest?.('.menu')) fecharMenus();
    if (!avisoIma.hidden && !avisoIma.contains(ev.target)) esconderAviso(); // tocou fora do aviso
  }

  // ---- Botões e controles ----
  function atualizarControles() {
    const { mostrarLinhas, mostrarGrade, terra, regua } = estado;
    const marcar = (acao, ligado) => $(`[data-acao="${acao}"]`).setAttribute('aria-pressed', String(ligado));
    marcar('grade', mostrarGrade);
    marcar('linhas', mostrarLinhas);
    marcar('campo-z', estado.mostrarCampoZ);
    atualizarOersted();
    marcar('terra', terra.ligado);
    marcar('regua', regua.visivel);
    marcar('grafico', grafico.visivel);
    marcar('ver-dentro', estado.verDentro);
    marcar('interacao', estado.interacao);
    marcar('pausar', estado.pausado);
    marcar('camara-lenta', estado.camaraLenta);
    marcar('forcas', estado.mostrarForcas);
    $('[data-saida="interacao"]').textContent = estado.interacao ? 'ligada' : 'desligada';
    $('[data-saida="pausar"]').innerHTML = estado.pausado
      ? '▶<span class="longo"> Continuar</span>'
      : '⏸<span class="longo"> Pausar</span>';
    $('[data-acao="pausar"]').setAttribute('aria-label', estado.pausado ? 'Continuar' : 'Pausar');
    for (const acao of ['pausar', 'camara-lenta', 'forcas']) $(`[data-acao="${acao}"]`).disabled = !estado.interacao;
    const sel = selecionado();
    if (sel) marcar('fixar', !!sel.fixo);
    for (const b of raiz.querySelectorAll('[data-acao="vetores"]')) b.setAttribute('aria-pressed', String(estado.vetores));
    marcar('incluir-terra', estado.incluirTerra && terra.ligado);
    $('[data-acao="incluir-terra"]').disabled = !terra.ligado;
    notaTerra.hidden = terra.ligado;
    entradaTerra.disabled = !terra.ligado;
    entradaTerra.value = String(terra.microtesla);
    saidaTerra.textContent = `${terra.microtesla} µT`;
    $('[data-acao="apagar-linha"]').hidden = !estado.linhaMedida;
    $('[data-acao="medir-linha"]').textContent = estado.linhaMedida
      ? '📏 Traçar outra linha de medida'
      : '📏 Medir ao longo de uma linha';
    $('[data-acao="remover-importado"]').hidden = !grafico.importado;
    const limites = [
      ['adicionar', estado.imas.length >= MAX_IMAS, `Máximo de ${MAX_IMAS} ímãs e correntes, juntos.`],
      ['adicionar-bussola', estado.bussolas.length >= MAX_BUSSOLAS, `Máximo de ${MAX_BUSSOLAS} bússolas.`],
      ['adicionar-gaussimetro', estado.gaussimetros.length >= MAX_GAUSSIMETROS, `Máximo de ${MAX_GAUSSIMETROS} gaussímetros.`],
    ];
    for (const [acao, cheio, texto] of limites) {
      for (const b of raiz.querySelectorAll(`[data-acao="${acao}"]`)) {
        b.disabled = cheio;
        b.title = cheio ? `${texto} Remova um para adicionar outro.` : '';
      }
    }
  }

  /** Baixa um arquivo de texto (funciona sem internet). */
  function baixar(nome, texto) {
    // o BOM no início faz o Excel reconhecer os acentos (UTF-8)
    const blob = new Blob(['﻿', texto], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportar() {
    if (!grafico.visivel) grafico.mostrar();
    const dados = grafico.exportar();
    if (!dados) {
      grafico.mostrarAviso(
        grafico.aba === 'tempo'
          ? 'Ainda não há medidas para exportar: deixe o gráfico gravando um pouco.'
          : 'Trace uma linha de medida antes de exportar.',
      );
      return;
    }
    baixar(dados.nome, dados.texto);
  }

  async function importar(arquivo) {
    try {
      const texto = await arquivo.text();
      grafico.importar(lerCsv(texto), arquivo.name);
    } catch (erro) {
      grafico.mostrar();
      grafico.mostrarAviso(`Não consegui ler o arquivo: ${erro.message}`);
    }
    atualizarControles();
  }

  function aoClicar(ev) {
    const botaoMenu = ev.target.closest('button[data-menu]');
    if (botaoMenu) {
      alternarMenu(botaoMenu);
      return;
    }
    const botao = ev.target.closest('button[data-acao]');
    // os botões do painel do gráfico são tratados por ele mesmo
    if (!botao || botao.closest('.painel-grafico')) return;
    const acao = botao.dataset.acao;
    if (acao === 'zoom-normal') {
      mudarZoom(1, { x: 0, y: 0 });
      return;
    }
    if (acao === 'fechar-dica') {
      dica.classList.add('fechada'); // (só no celular: no computador a dica fica)
      guardarLocal('dica-campo-fechada', '1');
      return;
    }
    const doMenuAdicionar = !!botao.closest('#menu-adicionar');
    if (acao === 'abrir-materiais') {
      location.hash = '#/campo-magnetico/materiais';
      return;
    }
    if (acao === 'adicionar') adicionarIma(botao.dataset.tipo);
    else if (acao === 'adicionar-bussola') adicionarBussola();
    else if (acao === 'adicionar-gaussimetro') adicionarGaussimetro();
    else if (acao === 'unidade') {
      const g = gaussimetroSelecionado();
      if (g) mudarUnidade(g, botao.dataset.unidade);
    } else if (acao === 'eixos') {
      const g = gaussimetroSelecionado();
      if (g) mudarEixos(g, botao.dataset.eixos);
    } else if (acao === 'info-gaussimetro') abrirInfo(TEXTO_GAUSSIMETRO);
    else if (acao === 'fechar-info') fecharInfo();
    else if (acao === 'calculo') {
      const g = gaussimetroSelecionado();
      if (g) abrirCalculo(g);
    } else if (acao === 'fechar-calculo') fecharCalculo();
    else if (acao === 'info-forcas') {
      if (painelForcas.hidden) abrirForcas();
      else fecharForcas();
    } else if (acao === 'fechar-forcas') fecharForcas();
    else if (acao === 'aba-forcas') mostrarAbaForcas(botao.dataset.aba);
    else if (acao === 'vetores') estado.vetores = !estado.vetores;
    else if (acao === 'aba-calculo') mostrarAbaCalculo(botao.dataset.aba);
    else if (acao === 'grade') estado.mostrarGrade = !estado.mostrarGrade;
    else if (acao === 'linhas') estado.mostrarLinhas = !estado.mostrarLinhas;
    else if (acao === 'campo-z') estado.mostrarCampoZ = !estado.mostrarCampoZ;
    else if (acao === 'oersted') montarOersted();
    else if (acao === 'fechar-oersted') fecharOersted();
    else if (acao === 'oersted-ligar' || acao === 'oersted-desligar') ligarOersted(acao === 'oersted-ligar');
    else if (acao === 'oersted-inverter') {
      const fio = fioDoOersted();
      if (fio) {
        fio.sentido = -fio.sentido;
        if (selecionado() === fio) mostrarValoresCorrente(fio);
        campoMudou();
      }
    }
    else if (acao === 'terra') {
      estado.terra.ligado = !estado.terra.ligado;
      campoMudou();
    } else if (acao === 'incluir-terra') {
      estado.incluirTerra = !estado.incluirTerra;
      campoMudou();
    } else if (acao === 'regua') {
      estado.regua.visivel = !estado.regua.visivel;
      if (estado.regua.visivel) {
        // coloca a régua na parte de baixo da tela, inteira à vista
        const v = vista();
        const comp = comprimentoCm() / 100;
        estado.regua.angulo = 0;
        estado.regua.x = -comp / 2;
        estado.regua.y = v.y1 - (REGUA_PX.altura + 14) / escala;
      }
    } else if (acao === 'grafico') {
      fecharMenus(); // o menu cobriria o gráfico
      if (grafico.visivel) grafico.esconder();
      else grafico.mostrar();
    } else if (acao === 'medir-linha') {
      fecharMenus();
      selecionar(null);
      ativarFerramentaLinha(true);
    } else if (acao === 'cancelar-linha') ativarFerramentaLinha(false);
    else if (acao === 'apagar-linha') {
      estado.linhaMedida = null;
      linhaMudou();
    } else if (acao === 'exportar') {
      fecharMenus();
      exportar();
    } else if (acao === 'importar') {
      fecharMenus();
      entradaArquivo.click();
    } else if (acao === 'remover-importado') grafico.removerImportado();
    else if (acao === 'girar-esq') girar(-1);
    else if (acao === 'girar-dir') girar(1);
    else if (acao === 'inverter') inverterCorrente();
    else if (acao === 'remover') removerSelecionado();
    else if (acao === 'quebrar') quebrarSelecionado(botao.dataset.corte);
    else if (acao === 'juntar') juntarSelecionado();
    else if (acao === 'ver-dentro') alternarVerDentro();
    else if (acao === 'fixar') alternarFixar();
    else if (acao === 'interacao') {
      estado.interacao = !estado.interacao;
      movimento.clear();
      paresAvisados.clear();
      if (avisoIma.dataset.tipo === 'interacao') esconderAviso();
      campoMudou();
    } else if (acao === 'pausar') {
      estado.pausado = !estado.pausado;
      acordarMesa();
    } else if (acao === 'camara-lenta') estado.camaraLenta = !estado.camaraLenta;
    else if (acao === 'forcas') estado.mostrarForcas = !estado.mostrarForcas;
    else if (acao === 'pergunta') abrirInfo(TEXTO_PERGUNTA);
    else if (acao === 'fechar-aviso') esconderAviso();
    else if (acao === 'desselecionar') selecionar(null);
    else if (acao === 'recolher-painel') recolherPainel(!painelIma.classList.contains('recolhido'));
    else if (acao === 'reiniciar') {
      fecharMenus();
      ativarFerramentaLinha(false);
      transicao = null;
      esconderAviso();
      estado = estadoInicial();
      movimento.clear();
      paresAvisados.clear();
      fecharCalculo();
      fecharOersted();
      grafico.zerar();
      selecionar(null);
      campoMudou();
    } else return;
    // depois de escolher o que adicionar, o menu se fecha
    if (doMenuAdicionar) fecharMenus();
    atualizarControles();
    pedirDesenho();
  }

  function aoMudarForca() {
    const sel = selecionado();
    if (!sel) return;
    sel.momento = Number(entradaForca.value);
    saidaForca.textContent = `${formatoMomento.format(sel.momento)} A·m²`;
    campoMudou();
    pedirDesenho();
  }

  function inverterCorrente() {
    const sel = selecionado();
    if (!sel || !ehCorrente(sel.tipo)) return;
    sel.sentido = -sel.sentido;
    mostrarValoresCorrente(sel);
    campoMudou();
  }

  function aoMudarCorrente() {
    const sel = selecionado();
    if (!sel || !ehCorrente(sel.tipo)) return;
    sel.corrente = Number(entradaCorrente.value);
    mostrarValoresCorrente(sel);
    campoMudou();
    pedirDesenho();
  }

  /** Comprimento (cm) e altura (cm) do fio deitado. */
  function aoMudarFioDeitado() {
    const sel = selecionado();
    if (!sel || sel.tipo !== 'fioDeitado') return;
    sel.comprimento = Number(entradaComprimento.value) / 100;
    sel.altura = Number(entradaAltura.value) / 100;
    mostrarValoresCorrente(sel);
    limitarPosicoes();
    campoMudou();
    pedirDesenho();
  }

  // ---- Experimento de Oersted (situação pronta) ----
  const fioDoOersted = () => estado.imas.find((o) => o.id === estado.oersted) ?? null;

  /**
   * Fio deitado de norte a sul, 1 cm acima de uma bússola grande, com o
   * campo da Terra ligado: sem corrente, a agulha aponta para o norte; ao
   * ligar, ela se desvia; invertendo a corrente, desvia para o outro lado.
   */
  function montarOersted() {
    fecharMenus();
    ativarFerramentaLinha(false);
    transicao = null;
    esconderAviso();
    fecharCalculo();
    fecharForcas();
    estado = estadoInicial();
    movimento.clear();
    paresAvisados.clear();
    grafico.zerar();
    if (zoom !== 1) mudarZoom(1, { x: 0, y: 0 });
    // a corrente vai para o norte (para cima na tela), por cima da agulha
    const fio = criarFonte('fioDeitado', 0, 0, -Math.PI / 2);
    // cabe na altura da tela, com folga para as pontas
    fio.comprimento = Math.min(0.24, Math.max(0.08, Math.floor((0.8 * altura) / escalaBase * 100) / 100));
    fio.ligado = false;
    estado.imas = [fio];
    estado.gaussimetros = [];
    estado.bussolas = [{ id: proximoIdBussola++, x: 0, y: 0, angulo: -Math.PI / 2, velocidade: 0, grande: true }];
    estado.terra.ligado = true;
    estado.oersted = fio.id;
    limitarPosicoes();
    selecionar(null);
    campoMudou();
    painelOersted.hidden = false;
    atualizarOersted();
  }

  /** Direção na tela (norte para cima), em palavras: "para o norte (para cima)". */
  function sentidoNaTela(angulo) {
    // a tela tem y para baixo: ângulo −90° aponta para cima (norte)
    const nomes = [
      'para o leste (para a direita)',
      'para o sudeste',
      'para o sul (para baixo)',
      'para o sudoeste',
      'para o oeste (para a esquerda)',
      'para o noroeste',
      'para o norte (para cima)',
      'para o nordeste',
    ];
    const k = Math.round(angulo / (Math.PI / 4));
    return nomes[((k % 8) + 8) % 8];
  }

  function ligarOersted(ligar) {
    const fio = fioDoOersted();
    if (!fio) return;
    fio.ligado = ligar;
    campoMudou();
  }

  function fecharOersted() {
    painelOersted.hidden = true;
    estado.oersted = null;
  }

  /** Botões e texto do painel do experimento, conforme o fio. */
  function atualizarOersted() {
    if (painelOersted.hidden) return;
    const fio = fioDoOersted();
    const ligado = !!fio && fio.ligado !== false;
    painelOersted.querySelector('[data-acao="oersted-ligar"]').disabled = !fio || ligado;
    painelOersted.querySelector('[data-acao="oersted-desligar"]').disabled = !fio || !ligado;
    painelOersted.querySelector('[data-acao="oersted-inverter"]').disabled = !fio;
    // no celular, é uma faixa embaixo: fica acima do gráfico e do painel do objeto
    let base = 0;
    if (noCelular() && !ehDeitado()) {
      if (grafico?.visivel) base = painelGrafico.offsetHeight + 8;
      if (!painelIma.hidden && painelIma.offsetTop > 0) base = Math.max(base, altura - painelIma.offsetTop + 4);
    }
    const bottom = base ? `${base + 4}px` : '';
    if (painelOersted.style.bottom !== bottom) painelOersted.style.bottom = bottom;
    const texto = !fio
      ? 'O fio do experimento foi removido. Escolha de novo Aplicações → Experimento de Oersted.'
      : ligado
      ? `Corrente ligada: ${formatoForca.format(fio.corrente)} A, ${sentidoNaTela(fio.angulo + (fio.sentido > 0 ? 0 : Math.PI))}. Veja a agulha se desviar.`
      : 'Corrente desligada: a agulha aponta para o norte, guiada só pelo campo da Terra.';
    if (saidaOersted.textContent !== texto) saidaOersted.textContent = texto;
  }

  function aoMudarVoltas() {
    const sel = selecionado();
    if (!sel || !ehCorrente(sel.tipo) || !TIPOS_CORRENTE[sel.tipo].voltas) return;
    sel.voltas = Number(entradaVoltas.value);
    mostrarValoresCorrente(sel);
    campoMudou();
    pedirDesenho();
  }

  function aoMudarTerra() {
    estado.terra.microtesla = Number(entradaTerra.value);
    saidaTerra.textContent = `${estado.terra.microtesla} µT`;
    campoMudou();
    pedirDesenho();
  }

  function aoEscolherArquivo() {
    const arquivo = entradaArquivo.files?.[0];
    if (arquivo) importar(arquivo);
    entradaArquivo.value = '';
  }

  function aoTeclarNaPagina(ev) {
    if (ev.key === 'Escape' && painelGrafico.classList.contains('tela-cheia')) {
      telaCheiaGrafico(false);
      return;
    }
    if (ev.key === 'Escape') {
      // Esc fecha uma coisa de cada vez: menu, janela, painel do cálculo, aviso, painel do objeto
      const menuAberto = [...botoesMenu].some((b) => b.getAttribute('aria-expanded') === 'true');
      const calculoAberto = !painelCalculo.hidden;
      fecharMenus();
      if (!janelaInfo.open) {
        fecharCalculo();
        fecharForcas();
      }
      if (ferramentaLinha) ativarFerramentaLinha(false);
      if (menuAberto || janelaInfo.open || calculoAberto) return;
      esconderDica();
      if (!avisoIma.hidden) esconderAviso();
      else if (estado.selecao !== null) {
        const estavaNoPainel = painelIma.contains(document.activeElement);
        selecionar(null);
        if (estavaNoPainel) canvas.focus({ preventScroll: true });
      }
    }
  }

  // ---- Painel "Como é calculado?" ----
  const painelCalculo = $('.painel-calculo:not(.painel-forcas)');
  const saidaCalculo = $('[data-saida="calculo-vivo"]');
  const saidaEixosVisor = $('[data-saida="calculo-eixos-visor"]');
  let ultimoCalculo = '';

  const MODELOS = {
    barra: 'ímã em barra: dipolo pontual no centro',
    disco: 'ímã em disco: dipolo pontual no centro',
    ferradura: 'ímã em ferradura: dois polos (N e S) nas pontas',
    fio: 'fio: fio reto e longo, B = μ0·i/(2π·d)',
    espira: 'espira: resultado exato de Biot–Savart',
    solenoide: 'solenoide: soma das N espiras',
    fioDeitado: 'fio deitado: Biot–Savart exato para um fio reto de comprimento finito, à altura h acima da mesa',
    terra: 'Terra: campo uniforme, para o norte (para cima)',
  };
  const escaparHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function abrirCalculo(g) {
    fecharForcas(); // um painel de explicação de cada vez
    estado.calculoId = g.id;
    if (!estado.vetoresJaLigado) {
      estado.vetores = true;
      estado.vetoresJaLigado = true;
    }
    painelCalculo.hidden = false;
    ultimoCalculo = '';
    painelCalculo.querySelector('.calculo-corpo').scrollTop = 0;
    atualizarControles();
    pedirDesenho();
  }

  function fecharCalculo() {
    estado.calculoId = null;
    painelCalculo.hidden = true;
    canvas.parentElement.classList.remove('calculo-aberto');
  }


  /**
   * O painel fica de um lado da tela (no computador, à direita; no
   * celular, embaixo) e passa para o outro (à esquerda, embaixo dos
   * controles; no celular, em cima) quando a sonda ficaria escondida.
   */
  function posicionarCalculo(g) {
    const area = canvas.parentElement;
    area.classList.add('calculo-aberto');
    const noCelular = ehCelular();
    const topo = 8; // o painel do objeto flutua perto dele (não fica mais no canto)
    painelCalculo.style.setProperty('--topo-alternativo', `${topo}px`);
    const p = paraTela(g.x, g.y);
    // espaço livre entre a ponta da sonda e o painel, em cada posição
    let livreNormal;
    let livreAlternativo;
    if (noCelular) {
      const h = painelCalculo.offsetHeight;
      livreNormal = altura - 4 - h - p.y;
      livreAlternativo = p.y - (4 + h);
    } else {
      const w = painelCalculo.offsetWidth;
      livreNormal = largura - 8 - w - p.x;
      livreAlternativo = p.y < topo ? Infinity : p.x - (8 + w);
    }
    // muda de lado só quando a sonda (com as setas, ~90 px) ficaria apertada
    // e o outro lado for claramente melhor (evita ficar trocando)
    const alt = painelCalculo.classList.contains('alternativo');
    const atual = alt ? livreAlternativo : livreNormal;
    const outro = alt ? livreNormal : livreAlternativo;
    if (atual < 90 && outro > atual + 40) painelCalculo.classList.toggle('alternativo');
  }

  function mostrarAbaCalculo(aba) {
    for (const b of painelCalculo.querySelectorAll('[data-acao="aba-calculo"]')) {
      b.setAttribute('aria-selected', String(b.dataset.aba === aba));
    }
    for (const d of painelCalculo.querySelectorAll('[data-aba-calculo]')) d.hidden = d.dataset.abaCalculo !== aba;
  }

  /** Reescreve o passo a passo (só quando algum número mudou). */
  function atualizarCalculo() {
    if (estado.calculoId === null) return;
    const g = estado.gaussimetros.find((o) => o.id === estado.calculoId);
    if (!g) {
      fecharCalculo();
      return;
    }
    // não cobre o gráfico, se ele estiver aberto
    painelCalculo.style.setProperty('--folga-grafico', grafico?.visivel ? `${painelGrafico.offsetHeight + 8}px` : '0px');
    posicionarCalculo(g);
    const titulo = escaparHtml(nomeGaussimetro(g));
    const eixosVisor = `Eixos do visor: <strong>${EIXOS_VISOR[g.eixos].nome}</strong> (${EIXOS_VISOR[g.eixos].descricao}). Troque no painel do gaussímetro ou tocando na faixa de eixos do visor.`;
    if (saidaEixosVisor.innerHTML !== eixosVisor) saidaEixosVisor.innerHTML = eixosVisor;
    const fonte = fonteEm(g.x, g.y);
    const m = fonte ? null : medidaDe(g);
    let html;
    if (!m) {
      const onde = fonte && ehCorrente(fonte.tipo) ? 'dentro do fio' : 'dentro do ímã';
      html = `<p class="calculo-onde">${titulo}</p><p class="calculo-aviso">A ponta da sonda está ${onde}: o gaussímetro não mede aqui. Leve a sonda para fora.</p>`;
    } else {
      const t = textosDoCalculo(m, g.unidade, g.angulo, g.eixos);
      const linhas = t.linhas
        .map(
          (l) => `<tr><th scope="row"><span class="cor-fonte" style="background:${l.cor}"></span>${escaparHtml(l.nome)}</th><td>${l.distancia}</td><td>${l.bx}</td><td>${l.by}</td>${t.temBz ? `<td>${l.bz}</td>` : ''}</tr>`,
        )
        .join('');
      const tipos = [...new Set(m.parcelas.map((p) => p.tipo))];
      const notas = [];
      if (t.temBz) {
        notas.push('Bz é a componente perpendicular à tela, criada pelos fios deitados: positiva saindo da tela (⊙), negativa entrando (⊗). A distância na tabela é até o centro do fio, medida na mesa; o fio fica à altura h acima dela.');
      }
      if (estado.terra.ligado && !estado.incluirTerra) {
        notas.push('O campo da Terra está ligado, mas não entra na medida (Medir → Incluir o campo da Terra nas medidas).');
      }
      const sonda = g.eixos === 'tela'
        ? `<p>O visor está nos <strong>eixos da tela</strong>, os mesmos da tabela: mostra exatamente Bx = ${t.visor.bx}, By = ${t.visor.by}${t.temBz ? `, Bz = ${t.visor.bz}` : ''} e |B| = ${t.visor.b}, em qualquer posição da sonda.</p>`
        : t.sonda
        ? `<p>A sonda está girada: a ponta aponta a φ = ${t.sonda.phi} do eixo x. O visor mostra as componentes nos eixos da sonda (y′ ao longo da haste, para a ponta; x′ perpendicular a ela):</p>
           <p class="formula bloco">Bx′ = Bx·sen φ − By·cos φ = ${t.visor.bx}<br>By′ = Bx·cos φ + By·sen φ = ${t.visor.by}<br>|B| = ${t.visor.b} (não muda ao girar a sonda)</p>`
        : `<p>A sonda está de pé (ponta para cima): os eixos da sonda são os mesmos x e y, e o visor mostra exatamente Bx = ${t.visor.bx}, By = ${t.visor.by} e |B| = ${t.visor.b}.</p>`;
      html = `
        <p class="calculo-onde">${titulo} · ponta da sonda · unidade: ${UNIDADES[g.unidade].simbolo}</p>
        ${
          m.parcelas.length
            ? `<div class="tabela-rolagem"><table class="tabela-calculo">
            <thead><tr><th scope="col">Fonte</th><th scope="col">Distância até a sonda</th><th scope="col">Bx</th><th scope="col">By</th>${t.temBz ? '<th scope="col">Bz</th>' : ''}</tr></thead>
            <tbody>${linhas}</tbody>
            <tfoot><tr><th scope="row"><span class="cor-fonte total"></span>Total (soma)</th><td></td><td>${t.total.bx}</td><td>${t.total.by}</td>${t.temBz ? `<td>${t.total.bz}</td>` : ''}</tr></tfoot>
          </table></div>`
            : '<p>Não há fontes de campo na tela: o campo é zero.</p>'
        }
        <p class="formula bloco">${t.modulo}</p>
        <p>Direção: ${t.direcao}</p>
        ${sonda}
        ${notas.map((n) => `<p class="nota-calculo">${n}</p>`).join('')}
        ${tipos.length ? `<p class="nota-calculo">Modelo de cada fonte: ${tipos.map((k) => MODELOS[k]).join('; ')}.</p>` : ''}`;
    }
    if (html !== ultimoCalculo) {
      saidaCalculo.innerHTML = html;
      ultimoCalculo = html;
    }
  }

  // ---- Painel "Como as forças são calculadas?" ----
  const painelForcas = $('.painel-forcas');
  const botaoInfoForcas = $('[data-acao="info-forcas"]');
  const saidaForcas = $('[data-saida="forcas-vivo"]');
  let ultimoForcas = '';

  function abrirForcas() {
    fecharCalculo();
    painelForcas.hidden = false;
    botaoInfoForcas.setAttribute('aria-expanded', 'true');
    ultimoForcas = '';
    painelForcas.querySelector('.calculo-corpo').scrollTop = 0;
    pedirDesenho();
  }

  function fecharForcas() {
    if (painelForcas.hidden) return;
    painelForcas.hidden = true;
    botaoInfoForcas.setAttribute('aria-expanded', 'false');
    canvas.parentElement.classList.remove('calculo-aberto');
  }

  function mostrarAbaForcas(aba) {
    for (const b of painelForcas.querySelectorAll('[data-acao="aba-forcas"]')) {
      b.setAttribute('aria-selected', String(b.dataset.aba === aba));
    }
    for (const d of painelForcas.querySelectorAll('[data-aba-forcas]')) d.hidden = d.dataset.abaForcas !== aba;
  }

  /**
   * No computador, o painel fica à direita, embaixo dos botões da mesa, e
   * passa para a esquerda (embaixo dos controles) se cobrir o ímã
   * selecionado; no celular, fica embaixo (ou em cima).
   */
  function posicionarForcas(ima) {
    const area = canvas.parentElement;
    area.classList.add('calculo-aberto');
    const noCelular = ehCelular();
    const topoNormal = noCelular ? 4 : barraMesa.offsetTop + barraMesa.offsetHeight + 8;
    const topoAlt = !noCelular && !painelIma.hidden ? painelIma.offsetTop + painelIma.offsetHeight + 8 : 8;
    painelForcas.style.setProperty('--topo-forcas', `${topoNormal}px`);
    painelForcas.style.setProperty('--topo-alternativo', `${topoAlt}px`);
    painelForcas.style.setProperty('--folga-grafico', grafico?.visivel ? `${painelGrafico.offsetHeight + 8}px` : '0px');
    if (!ima) return;
    const c = centroDeMassa(ima);
    const p = paraTela(c.x, c.y);
    let livreNormal;
    let livreAlternativo;
    if (noCelular) {
      const h = painelForcas.offsetHeight;
      livreNormal = altura - 4 - h - p.y;
      livreAlternativo = p.y - (4 + h);
    } else {
      const w = painelForcas.offsetWidth;
      livreNormal = p.y < topoNormal ? Infinity : largura - 8 - w - p.x;
      livreAlternativo = p.y < topoAlt ? Infinity : p.x - (8 + w);
    }
    const alt = painelForcas.classList.contains('alternativo');
    const atual = alt ? livreAlternativo : livreNormal;
    const outro = alt ? livreNormal : livreAlternativo;
    if (atual < 60 && outro > atual + 40) painelForcas.classList.toggle('alternativo');
  }

  /** Reescreve a parte "ao vivo" (só quando algum número mudou). */
  function atualizarForcas() {
    if (painelForcas.hidden) return;
    const obj = selecionado();
    const dados = forcasSobre(obj, estado.imas);
    posicionarForcas(dados ? obj : null);
    let html;
    if (!dados) {
      const motivo = obj
        ? `${escaparHtml(nomeDoObjeto(obj, estado.imas))} não é um ímã que se move.`
        : 'Nenhum ímã selecionado.';
      html = `<p class="calculo-aviso">${motivo} Toque num ímã para ver as forças sobre ele.</p>`;
    } else {
      const t = textosDasForcas(dados, estado.imas);
      const linhas = t.linhas
        .map(
          (l) =>
            `<tr><th scope="row">${escaparHtml(l.nome)}</th><td>${l.distancia}</td><td>${l.fx}</td><td>${l.fy}</td><td>${l.modulo}</td><td>${l.efeito}</td></tr>`,
        )
        .join('');
      const notas = [];
      if (!estado.interacao) {
        notas.push('A interação entre ímãs está desligada: as forças existem, mas os ímãs não se movem.');
      } else if (obj.fixo) {
        notas.push('Este ímã está fixado: as forças agem, mas ele não se move.');
      }
      if (estado.terra.ligado) notas.push('O campo da Terra não entra nas forças (é fraco demais para mover os ímãs na mesa).');
      html = `
        <p class="calculo-onde">${escaparHtml(nomeDoObjeto(obj, estado.imas))}</p>
        <p>Momento magnético: <span class="formula">m = ${t.momento}</span></p>
        <p>Força resultante: <span class="formula">|F| = ${t.total.modulo}</span>${
          t.direcao ? `, a ${t.direcao} do eixo x` : ''
        } <span class="calculo-componentes">(Fx = ${t.total.fx}, Fy = ${t.total.fy})</span></p>
        ${t.torque ? `<p>Torque: <span class="formula">τ = ${t.torque}</span></p>` : ''}
        ${
          t.linhas.length
            ? `<div class="tabela-rolagem"><table class="tabela-calculo">
            <thead><tr><th scope="col">Fonte</th><th scope="col">Distância</th><th scope="col">Fx</th><th scope="col">Fy</th><th scope="col">|F|</th><th scope="col">Efeito</th></tr></thead>
            <tbody>${linhas}</tbody>
            <tfoot><tr><th scope="row">Total (soma)</th><td></td><td>${t.total.fx}</td><td>${t.total.fy}</td><td>${t.total.modulo}</td><td></td></tr></tfoot>
          </table></div>`
            : '<p>Não há outros ímãs nem correntes na mesa: nenhuma força age sobre este ímã.</p>'
        }
        <p class="nota-calculo">Eixos: x para a direita, y para cima. Distância entre os centros. A força de contato, quando os ímãs se encostam, não entra na tabela nem na seta.</p>
        ${notas.map((n) => `<p class="nota-calculo">${n}</p>`).join('')}`;
    }
    if (html !== ultimoForcas) {
      saidaForcas.innerHTML = html;
      ultimoForcas = html;
    }
  }

  // ---- Unidade e "Mais informações" do gaussímetro ----
  function marcarUnidade(g) {
    for (const b of botoesUnidade) b.setAttribute('aria-pressed', String(b.dataset.unidade === g.unidade));
    for (const b of botoesEixos) b.setAttribute('aria-pressed', String(b.dataset.eixos === g.eixos));
    notaEixos.textContent = EIXOS_VISOR[g.eixos].descricao;
  }

  /** Eixos do visor: 'tela' (x para a direita, y para cima) ou 'sonda'. */
  function mudarEixos(g, eixos) {
    if (!EIXOS_VISOR[eixos] || g.eixos === eixos) return;
    g.eixos = eixos;
    marcarUnidade(g);
    pedirDesenho();
    grafico.redesenhar(); // o gráfico B × tempo grava Bx e By nesses eixos
  }

  function mudarUnidade(g, unidade) {
    if (!UNIDADES[unidade] || g.unidade === unidade) return;
    g.unidade = unidade;
    marcarUnidade(g);
    pedirDesenho();
    grafico.redesenhar(); // o gráfico usa a unidade do mostrador
  }

  let focoAntesDaInfo = null;
  function abrirInfo(html) {
    if (janelaInfo.open) return;
    fecharMenus();
    textoInfo.innerHTML = html;
    focoAntesDaInfo = document.activeElement;
    if (janelaInfo.showModal) janelaInfo.showModal();
    else janelaInfo.setAttribute('open', ''); // navegadores antigos
    janelaInfo.querySelector('.texto-info').scrollTop = 0;
  }

  function fecharInfo() {
    if (!janelaInfo.open) return;
    if (janelaInfo.close) janelaInfo.close();
    else {
      janelaInfo.removeAttribute('open');
      aoFecharInfo();
    }
  }

  function aoFecharInfo() {
    focoAntesDaInfo?.focus?.({ preventScroll: true });
    focoAntesDaInfo = null;
  }

  /** Tocar fora da janela (no fundo escurecido) também fecha. */
  function aoClicarNaJanela(ev) {
    if (ev.target === janelaInfo) fecharInfo();
  }

  // ---- Gráfico em tela cheia (no celular: tocar no gráfico o amplia) ----
  function telaCheiaGrafico(ligar) {
    painelGrafico.classList.toggle('tela-cheia', ligar);
    botaoTelaCheia.setAttribute('aria-pressed', String(ligar));
    const nome = ligar ? 'Sair da tela cheia' : 'Abrir o gráfico em tela cheia';
    botaoTelaCheia.setAttribute('aria-label', nome);
    botaoTelaCheia.textContent = ligar ? '⤡' : '⛶';
    botaoTelaCheia.title = nome;
  }

  painelGrafico.addEventListener('click', (ev) => {
    const cheia = painelGrafico.classList.contains('tela-cheia');
    if (ev.target.closest('[data-acao="tela-cheia-grafico"]')) telaCheiaGrafico(!cheia);
    else if (ev.target.closest('[data-acao="fechar-grafico"]')) telaCheiaGrafico(false);
    else if (!cheia && noCelular() && ev.target.closest('.grafico-area')) telaCheiaGrafico(true);
  });

  // ---- Gráfico ----
  grafico = criarPainelGrafico(painelGrafico, {
    lerGaussimetros: () => estado.gaussimetros.map((g) => ({ id: g.id, leitura: leituraDe(g) })),
    gaussimetroDoGrafico: () => {
      const g = gaussimetroSelecionado() ?? estado.gaussimetros[0];
      if (!g) return null;
      return { id: g.id, nome: nomeGaussimetro(g), unidade: g.unidade };
    },
    medirLinha,
    aoMudar: () => {
      if (!grafico.visivel) telaCheiaGrafico(false);
      atualizarControles();
    },
  });

  raiz.addEventListener('click', aoClicar);
  for (const b of botoesCorte) {
    b.addEventListener('pointerenter', () => mostrarPreviaCorte(b.dataset.corte));
    b.addEventListener('pointerleave', () => mostrarPreviaCorte(null));
    b.addEventListener('focus', () => mostrarPreviaCorte(b.dataset.corte));
    b.addEventListener('blur', () => mostrarPreviaCorte(null));
  }
  document.addEventListener('pointerdown', aoTocarFora);
  document.addEventListener('keydown', aoTeclarNaPagina);
  canvas.addEventListener('pointerdown', aoPressionarCanvas);
  canvas.addEventListener('pointermove', aoMoverCanvas);
  canvas.addEventListener('pointerup', aoSoltarCanvas);
  canvas.addEventListener('pointercancel', aoSoltarCanvas);
  canvas.addEventListener('keydown', aoTeclar);
  entradaForca.addEventListener('input', aoMudarForca);
  entradaTerra.addEventListener('input', aoMudarTerra);
  entradaCorrente.addEventListener('input', aoMudarCorrente);
  entradaVoltas.addEventListener('input', aoMudarVoltas);
  entradaComprimento.addEventListener('input', aoMudarFioDeitado);
  entradaAltura.addEventListener('input', aoMudarFioDeitado);
  entradaArquivo.addEventListener('change', aoEscolherArquivo);
  janelaInfo.addEventListener('close', aoFecharInfo);
  janelaInfo.addEventListener('click', aoClicarNaJanela);

  if (lerLocal('dica-campo-fechada') === '1') dica.classList.add('fechada');
  atualizarControles();
  const observador = new ResizeObserver(() => redimensionar());
  observador.observe(canvas.parentElement);
  redimensionar();
  // o texto dos desenhos (gaussímetro, rótulos) troca para a Nunito quando ela chega
  const pararFontes = aoCarregarFontes(() => {
    camadaValida = false;
    pedirDesenho();
  });

  // função de limpeza, chamada ao sair da página
  return () => {
    desmontado = true;
    pararFontes();
    observador.disconnect();
    grafico.destruir();
    fecharInfo();
    raiz.removeEventListener('click', aoClicar);
    document.removeEventListener('pointerdown', aoTocarFora);
    document.removeEventListener('keydown', aoTeclarNaPagina);
  };
}
