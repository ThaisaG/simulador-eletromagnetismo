import { describe, it, expect } from 'vitest';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import {
  BARRA,
  CENTRO_MEIO_DISCO,
  FERRADURA,
  PERNA_FERRADURA,
  comprimentoDaBarra,
  contemPonto,
  criarIma,
  dipolosDoIma,
  ehPedaco,
  larguraDaBarra,
  montarFontes,
  polosDoIma,
} from '../src/modulos/campo-magnetico/imas.js';
import {
  CORTES,
  FRACAO_MINIMA,
  cortesDoIma,
  dominiosDoIma,
  fracaoDoVolume,
  linhaDoCorte,
  mensagemDoCorte,
  nomeDoPedaco,
  podeCortar,
  quebrar,
  MAX_OBJETOS_AO_QUEBRAR,
  MENSAGEM_QUEBRAR,
  TEXTO_DOMINIOS,
  dominiosDaBarra,
  pedacosDoGrupo,
  podeQuebrar,
  posicoesAfastadas,
  posicoesParaJuntar,
  quebrarAoMeio,
  unirPedacos,
} from '../src/modulos/campo-magnetico/quebrar.js';
import { forcaEntre } from './util-forca.js';

let id = 1000;
const novoId = () => id++;
const campo = (imas, x, y) => campoTotal(montarFontes(imas), x, y);
const perto = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol;

describe('Quebrar o ímã ao meio', () => {
  const barra = criarIma('barra', 0.01, -0.02, 0.3, 1.2);

  it('dá dois ímãs completos, com a metade do tamanho e da força cada um', () => {
    const [sul, norte] = quebrarAoMeio(barra, novoId);
    for (const p of [sul, norte]) {
      expect(p.tipo).toBe('barra');
      expect(p.fracao).toBe(0.5);
      expect(comprimentoDaBarra(p)).toBeCloseTo(BARRA.comprimento / 2, 12);
      expect(p.momento).toBeCloseTo(0.6, 12); // força proporcional ao tamanho
      // mesmo sentido: cada pedaço tem polo Sul atrás e polo Norte à frente
      expect(p.angulo).toBe(barra.angulo);
    }
    expect(sul.id).not.toBe(norte.id);
    expect(sul.momento + norte.momento).toBeCloseTo(barra.momento, 12);
  });

  it('os pedaços ocupam exatamente o lugar da barra, encostados', () => {
    const [sul, norte] = quebrarAoMeio(barra, novoId);
    const L = BARRA.comprimento;
    const u = { x: Math.cos(barra.angulo), y: Math.sin(barra.angulo) };
    // pontos ao longo da barra: cada um está em um (e só um) pedaço
    for (const t of [-0.45, -0.3, -0.1, 0.1, 0.3, 0.45]) {
      const x = barra.x + t * L * u.x;
      const y = barra.y + t * L * u.y;
      expect(contemPonto(barra, x, y)).toBe(true);
      expect(contemPonto(sul, x, y)).toBe(t < 0);
      expect(contemPonto(norte, x, y)).toBe(t > 0);
    }
    // o pedaço do lado Sul fica atrás (na direção do polo Sul)
    expect((sul.x - barra.x) * u.x + (sul.y - barra.y) * u.y).toBeLessThan(0);
  });

  it('não existe polo isolado: no corte, o campo vai do novo polo Norte para o novo polo Sul', () => {
    const pedacos = quebrarAoMeio(criarIma('barra', 0, 0, 0, 1), novoId);
    const [a, b] = posicoesAfastadas(pedacos, 0.01);
    Object.assign(pedacos[0], a);
    Object.assign(pedacos[1], b);
    // no meio da fresta entre os pedaços, B aponta do Sul para o Norte (+x),
    // como entre o polo Norte de um ímã e o polo Sul de outro
    const bMeio = campo(pedacos, 0, 0);
    expect(bMeio.bx).toBeGreaterThan(0);
    expect(Math.abs(bMeio.by)).toBeLessThan(1e-9 + Math.abs(bMeio.bx) * 1e-6);
    // e cada pedaço sozinho também tem os dois polos: o campo sai pela
    // frente (Norte) e entra por trás (Sul), com o mesmo sentido nas pontas
    for (const p of pedacos) {
      const L = comprimentoDaBarra(p);
      const frente = campo([p], p.x + L / 2 + 0.005, p.y);
      const tras = campo([p], p.x - L / 2 - 0.005, p.y);
      expect(frente.bx).toBeGreaterThan(0);
      expect(tras.bx).toBeGreaterThan(0);
    }
  });

  it('o campo total é a soma: longe, os pedaços encostados valem a barra inteira', () => {
    const inteira = criarIma('barra', 0, 0, 0, 1);
    const pedacos = quebrarAoMeio(inteira, novoId);
    for (const [x, y] of [[0.6, 0], [0, 0.6], [-0.48, 0.36]]) {
      const b1 = campo([inteira], x, y);
      const b2 = campo(pedacos, x, y);
      const soma = campo([pedacos[0]], x, y);
      const outro = campo([pedacos[1]], x, y);
      expect(b2.bx).toBeCloseTo(soma.bx + outro.bx, 15);
      expect(Math.hypot(b2.bx - b1.bx, b2.by - b1.by)).toBeLessThan(0.02 * Math.hypot(b1.bx, b1.by));
    }
  });

  it('pode quebrar de novo, até pedaços de 1 cm', () => {
    let atual = criarIma('barra', 0, 0, 0, 1);
    const tamanhos = [];
    while (podeQuebrar(atual, 1).pode) {
      atual = quebrarAoMeio(atual, novoId)[0];
      tamanhos.push(comprimentoDaBarra(atual) * 100);
    }
    expect(tamanhos.map((t) => Math.round(t * 10) / 10)).toEqual([4, 2, 1]);
    expect(atual.fracao).toBe(FRACAO_MINIMA);
    expect(atual.momento).toBeCloseTo(1 / 8, 12);
    expect(podeQuebrar(atual, 1).motivo).toMatch(/pequeno/);
  });

  it('respeita o limite de objetos na tela e quebra os três tipos de ímã', () => {
    const barra2 = criarIma('barra');
    expect(podeQuebrar(barra2, MAX_OBJETOS_AO_QUEBRAR - 1).pode).toBe(true);
    expect(podeQuebrar(barra2, MAX_OBJETOS_AO_QUEBRAR).pode).toBe(false);
    expect(podeQuebrar(criarIma('disco'), 1).pode).toBe(true);
    expect(podeQuebrar(criarIma('ferradura'), 1).pode).toBe(true);
    expect(podeQuebrar({ tipo: 'fio' }, 1).pode).toBe(false);
  });

  it('ao quebrar, os pedaços se afastam um pouco ao longo do eixo', () => {
    const pedacos = quebrarAoMeio(criarIma('barra', 0, 0, Math.PI / 2, 1), novoId);
    const [a, b] = posicoesAfastadas(pedacos, 0.01);
    expect(perto(a.x, 0, 1e-12) && perto(b.x, 0, 1e-12)).toBe(true);
    expect(b.y - a.y).toBeCloseTo(BARRA.comprimento / 2 + 0.01, 12);
  });

  it('a mensagem e o texto dos domínios são os combinados', () => {
    expect(MENSAGEM_QUEBRAR).toBe(
      'Não existe polo magnético isolado: cada pedaço continua sendo um ímã completo, com polo norte e polo sul.',
    );
    expect(TEXTO_DOMINIOS).toMatch(/^Dentro do ímã existem pequenas regiões chamadas domínios magnéticos/);
    expect(TEXTO_DOMINIOS).toMatch(/então cada pedaço também é um ímã\.$/);
  });
});

describe('Juntar os pedaços', () => {
  /** Quebra a barra em 4 pedaços e espalha todos pela tela. */
  function quatroPedacos() {
    const barra = criarIma('barra', 0, 0, 0, 1.6);
    const [a, b] = quebrarAoMeio(barra, novoId);
    const pedacos = [...quebrarAoMeio(a, novoId), ...quebrarAoMeio(b, novoId)];
    const lugares = [[-0.1, 0.05, 1], [0.08, -0.06, 2], [0.02, 0.1, -0.5], [-0.05, -0.08, 3]];
    pedacos.forEach((p, k) => Object.assign(p, { x: lugares[k][0], y: lugares[k][1], angulo: lugares[k][2] }));
    return { barra, pedacos };
  }

  it('os pedaços do mesmo ímã formam um grupo', () => {
    const { pedacos } = quatroPedacos();
    const outro = criarIma('barra');
    const todos = [...pedacos, outro];
    expect(pedacosDoGrupo(todos, pedacos[2])).toHaveLength(4);
    expect(pedacosDoGrupo(todos, outro)).toEqual([outro]);
  });

  it('encaixa os pedaços encostados, na ordem original, em volta do selecionado', () => {
    const { pedacos } = quatroPedacos();
    const ancora = pedacos[2];
    const { alvos } = posicoesParaJuntar(pedacos, ancora);
    const alvoAncora = alvos.get(ancora);
    expect(alvoAncora.x).toBeCloseTo(ancora.x, 12);
    expect(alvoAncora.y).toBeCloseTo(ancora.y, 12);
    const u = { x: Math.cos(ancora.angulo), y: Math.sin(ancora.angulo) };
    const posicao = (p) => {
      const a = alvos.get(p);
      return (a.x - ancora.x) * u.x + (a.y - ancora.y) * u.y;
    };
    // 2 cm entre centros vizinhos, do lado Sul para o lado Norte
    const ordem = pedacos.map(posicao);
    for (let k = 1; k < ordem.length; k++) expect(ordem[k] - ordem[k - 1]).toBeCloseTo(0.02, 12);
    for (const p of pedacos) expect(alvos.get(p).angulo).toBe(ancora.angulo);
  });

  it('juntos de novo, formam um só ímã igual ao original', () => {
    const { barra, pedacos } = quatroPedacos();
    const ancora = pedacos[1];
    const { alvos } = posicoesParaJuntar(pedacos, ancora);
    for (const p of pedacos) Object.assign(p, alvos.get(p));
    const unido = unirPedacos(pedacos, ancora, novoId());
    expect(unido.fracao).toBeUndefined(); // de volta à barra inteira
    expect(comprimentoDaBarra(unido)).toBeCloseTo(BARRA.comprimento, 12);
    expect(unido.momento).toBeCloseTo(barra.momento, 12);
    // o ímã unido ocupa o lugar dos pedaços encaixados
    const L = BARRA.comprimento;
    const u = { x: Math.cos(unido.angulo), y: Math.sin(unido.angulo) };
    for (const t of [-0.45, -0.2, 0.2, 0.45]) {
      const x = unido.x + t * L * u.x;
      const y = unido.y + t * L * u.y;
      expect(pedacos.some((p) => contemPonto(p, x, y))).toBe(true);
    }
  });

  it('se faltar um pedaço, junta os que sobraram (ímã menor, com a soma das forças)', () => {
    const { pedacos } = quatroPedacos();
    const restantes = pedacos.slice(0, 3);
    const unido = unirPedacos(restantes, restantes[0], novoId());
    expect(comprimentoDaBarra(unido)).toBeCloseTo(0.06, 12);
    expect(unido.momento).toBeCloseTo(1.2, 12);
    expect(unido.grupo).toBe(restantes[0].grupo);
  });
});

describe('Ver por dentro: domínios magnéticos', () => {
  it('a barra tem uma grade de domínios que cobre todo o ímã', () => {
    const barra = criarIma('barra');
    const d = dominiosDaBarra(barra, 0.005);
    expect(d).toHaveLength(16 * 4); // 8 cm × 2 cm em quadradinhos de 0,5 cm
    for (const p of d) {
      expect(Math.abs(p.x)).toBeLessThan(BARRA.comprimento / 2);
      expect(Math.abs(p.y)).toBeLessThan(BARRA.largura / 2);
    }
    expect(dominiosDaBarra(barra, 0.01)).toHaveLength(8 * 2);
  });

  it('ao quebrar, cada pedaço fica com os mesmos domínios que tinha (continuam alinhados)', () => {
    const barra = criarIma('barra', 0, 0, 0, 1);
    const pedacos = quebrarAoMeio(barra, novoId);
    const noMundo = (ima) =>
      dominiosDaBarra(ima, 0.005)
        .map((p) => `${(ima.x + p.x).toFixed(6)},${(ima.y + p.y).toFixed(6)}`)
        .sort();
    expect([...noMundo(pedacos[0]), ...noMundo(pedacos[1])].sort()).toEqual(noMundo(barra));
    // até o menor pedaço (1 cm) tem domínios
    let p = barra;
    for (let k = 0; k < 3; k++) p = quebrarAoMeio(p, novoId)[0];
    expect(dominiosDaBarra(p, 0.005)).toHaveLength(2 * 4);
    expect(dominiosDaBarra(p, 0.01)).toHaveLength(1 * 2);
  });
});

describe('Quebrar: dois cortes e os três tipos de ímã', () => {
  const casos = [
    ['barra', 'atravessando'],
    ['barra', 'ao-longo'],
    ['disco', 'atravessando'],
    ['disco', 'ao-longo'],
    ['ferradura', 'atravessando'],
    ['ferradura', 'ao-longo'],
    ['ferradura', 'perna-norte'],
    ['ferradura', 'perna-sul'],
  ];
  /** Componente da força sobre b na direção de a para b (> 0: repulsão). */
  function forcaRadial(a, b) {
    const f = forcaEntre(b, [a]);
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return (f.fx * (b.x - a.x) + f.fy * (b.y - a.y)) / d;
  }
  /** Os pedaços, já afastados como na animação. */
  function cortar(tipo, corte, angulo = 0.4) {
    const ima = criarIma(tipo, 0.01, -0.02, angulo, 1.2);
    const r = quebrar(ima, corte, novoId);
    const encostados = r.pedacos.map((p) => ({ ...p }));
    r.pedacos.forEach((p, k) => Object.assign(p, r.afastar[k]));
    return { ima, ...r, encostados };
  }

  it('cada tipo oferece os cortes combinados', () => {
    expect(cortesDoIma(criarIma('barra'))).toEqual(['atravessando', 'ao-longo']);
    expect(cortesDoIma(criarIma('disco'))).toEqual(['atravessando', 'ao-longo']);
    expect(cortesDoIma(criarIma('ferradura'))).toEqual(['atravessando', 'ao-longo', 'perna-norte', 'perna-sul']);
    expect(cortesDoIma({ tipo: 'solenoide' })).toEqual([]);
    expect(CORTES.atravessando.rotulo).toBe('Cortar atravessando os polos');
    expect(CORTES['ao-longo'].rotulo).toBe('Cortar ao longo dos polos');
  });

  for (const [tipo, corte] of casos) {
    it(`${tipo}, ${corte}: os pedaços ocupam o lugar do ímã, sem sobrar nem faltar`, () => {
      const { ima, encostados } = cortar(tipo, corte);
      let dentro = 0;
      for (let i = -40; i <= 40; i++) {
        for (let j = -40; j <= 40; j++) {
          const x = ima.x + i * 0.001 + 0.00031;
          const y = ima.y + j * 0.001 + 0.00017;
          const n = encostados.filter((p) => contemPonto(p, x, y)).length;
          if (contemPonto(ima, x, y)) {
            expect(n).toBe(1);
            dentro++;
          } else expect(n).toBe(0);
        }
      }
      expect(dentro).toBeGreaterThan(100);
    });

    it(`${tipo}, ${corte}: a força total se divide entre os pedaços, e longe valem o ímã inteiro`, () => {
      const { ima, encostados } = cortar(tipo, corte);
      expect(encostados.reduce((t, p) => t + p.momento, 0)).toBeCloseTo(ima.momento, 12);
      for (const p of encostados) expect(fracaoDoVolume(p)).toBeGreaterThan(0);
      expect(encostados.reduce((t, p) => t + fracaoDoVolume(p), 0)).toBeCloseTo(1, 12);
      for (const [x, y] of [[0.6, 0], [0, 0.6], [-0.48, 0.36]]) {
        const b1 = campo([ima], x, y);
        const b2 = campo(encostados, x, y);
        expect(Math.hypot(b2.bx - b1.bx, b2.by - b1.by)).toBeLessThan(0.03 * Math.hypot(b1.bx, b1.by));
      }
    });

    it(`${tipo}, ${corte}: juntar devolve o ímã original`, () => {
      const { ima, pedacos } = cortar(tipo, corte);
      // espalha os pedaços
      pedacos[0].x += 0.07;
      pedacos[0].angulo += 1;
      const ancora = pedacos[1];
      const { alvos } = posicoesParaJuntar(pedacos, ancora);
      for (const p of pedacos) Object.assign(p, alvos.get(p));
      const unido = unirPedacos(pedacos, ancora, novoId());
      expect(unido.tipo).toBe(tipo);
      expect(ehPedaco(unido)).toBe(false);
      for (const c of ['fracao', 'fracaoLargura', 'metade', 'trecho', 'origem']) expect(unido[c]).toBeUndefined();
      expect(unido.momento).toBeCloseTo(ima.momento, 12);
      // o ímã unido ocupa exatamente o lugar dos pedaços encaixados
      expect(unido.angulo).toBe(ancora.angulo);
      for (let i = -30; i <= 30; i++) {
        for (let j = -30; j <= 30; j++) {
          const x = unido.x + i * 0.0015 + 0.00031;
          const y = unido.y + j * 0.0015 + 0.00017;
          expect(pedacos.some((p) => contemPonto(p, x, y))).toBe(contemPonto(unido, x, y));
        }
      }
    });
  }

  it('atravessando os polos, os pedaços se atraem; ao longo dos polos, se repelem', () => {
    for (const [tipo, corte] of casos) {
      const { pedacos } = cortar(tipo, corte);
      const f = forcaRadial(pedacos[0], pedacos[1]);
      if (corte === 'ao-longo') expect(f, `${tipo} ${corte}`).toBeGreaterThan(0);
      else expect(f, `${tipo} ${corte}`).toBeLessThan(0);
    }
  });

  it('ao quebrar, os pedaços se afastam um pouco (mais quando se repelem)', () => {
    for (const [tipo, corte] of casos) {
      const { encostados, afastar } = cortar(tipo, corte);
      const antes = Math.hypot(encostados[1].x - encostados[0].x, encostados[1].y - encostados[0].y);
      const depois = Math.hypot(afastar[1].x - afastar[0].x, afastar[1].y - afastar[0].y);
      expect(depois - antes, `${tipo} ${corte}`).toBeGreaterThan(0.004);
      expect(depois - antes).toBeLessThan(0.02);
    }
  });

  it('as mensagens explicam cada corte', () => {
    expect(mensagemDoCorte('atravessando')).toMatch(/^Não existe polo magnético isolado/);
    expect(mensagemDoCorte('atravessando')).toMatch(/um polo N e um polo S, frente a frente.*se atraem/);
    expect(mensagemDoCorte('ao-longo')).toMatch(/mesmas pontas do ímã original.*se repelem e se afastam um pouco/);
    expect(mensagemDoCorte('perna-norte')).toMatch(/polo novo apareceu na face do corte/);
  });

  it('barra ao longo dos polos: duas barras finas lado a lado, com o mesmo sentido', () => {
    const barra = criarIma('barra', 0, 0, 0, 1);
    const { pedacos } = quebrar(barra, 'ao-longo', novoId);
    for (const p of pedacos) {
      expect(comprimentoDaBarra(p)).toBeCloseTo(BARRA.comprimento, 12);
      expect(larguraDaBarra(p)).toBeCloseTo(BARRA.largura / 2, 12);
      expect(p.momento).toBeCloseTo(0.5, 12);
      expect(p.angulo).toBe(0);
      expect(p.x).toBeCloseTo(0, 12);
    }
    expect(pedacos[1].y - pedacos[0].y).toBeCloseTo(BARRA.largura / 2, 12);
    expect(nomeDoPedaco(pedacos[0])).toBe('Pedaço de ímã (8 cm × 1 cm)');
    // dá para afinar até 0,5 cm
    const [fina] = quebrar(pedacos[0], 'ao-longo', novoId).pedacos;
    expect(larguraDaBarra(fina)).toBeCloseTo(0.005, 12);
    expect(podeCortar(fina, 'ao-longo', 1).motivo).toMatch(/fino/);
    expect(podeCortar(fina, 'atravessando', 1).pode).toBe(true);
  });

  it('disco: as metades seguem a magnetização do desenho (S à esquerda, N à direita)', () => {
    const disco = criarIma('disco', 0, 0, 0, 1);
    // atravessando: corte em x = 0; metade do lado Sul e metade do lado Norte
    const [sul, norte] = quebrar(disco, 'atravessando', novoId).pedacos;
    expect(sul.x).toBeCloseTo(-CENTRO_MEIO_DISCO, 12);
    expect(norte.x).toBeCloseTo(CENTRO_MEIO_DISCO, 12);
    // cada metade é um ímã com o mesmo sentido: o novo polo N do pedaço
    // da esquerda fica na face reta, frente a frente com o novo S
    for (const p of [sul, norte]) {
      expect(p.momento).toBeCloseTo(0.5, 12);
      const [d] = dipolosDoIma(p);
      expect(d.mx).toBeGreaterThan(0);
      expect(d.my).toBeCloseTo(0, 12);
    }
    expect(contemPonto(sul, -0.01, 0)).toBe(true);
    expect(contemPonto(sul, 0.005, 0)).toBe(false);
    // ao longo: corte em y = 0; as duas metades ficam lado a lado
    const [a, b] = quebrar(disco, 'ao-longo', novoId).pedacos;
    expect(a.y).toBeCloseTo(-CENTRO_MEIO_DISCO, 12);
    expect(b.y).toBeCloseTo(CENTRO_MEIO_DISCO, 12);
    expect(nomeDoPedaco(a)).toBe('Metade do ímã em disco');
    expect(podeCortar(a, 'atravessando', 1).pode).toBe(false);
  });

  /** Polos de um pedaço de ferradura: { norte, sul } (médias, no mundo). */
  function polos(p) {
    const ps = polosDoIma(p);
    const media = (l) => ({ x: l.reduce((t, q) => t + q.x, 0) / l.length, y: l.reduce((t, q) => t + q.y, 0) / l.length, q: l.reduce((t, q) => t + q.q, 0) });
    return { norte: media(ps.filter((q) => q.q > 0)), sul: media(ps.filter((q) => q.q < 0)) };
  }

  it('ferradura atravessando os polos: divide na curva em duas peças em L, cada uma com N e S', () => {
    const ferradura = criarIma('ferradura', 0, 0, 0, 1);
    const inteira = polos(ferradura);
    const [ladoN, ladoS] = quebrar(ferradura, 'atravessando', novoId).pedacos;
    const curva = { x: FERRADURA.curvaX - FERRADURA.braco, y: 0 }; // ponto mais fundo da curva
    const pn = polos(ladoN);
    const ps = polos(ladoS);
    // a ponta Norte continua Norte; o polo novo (Sul) está na face do corte
    expect(Math.hypot(pn.norte.x - inteira.norte.x, pn.norte.y - inteira.norte.y)).toBeLessThan(1e-12);
    expect(Math.hypot(pn.sul.x - curva.x, pn.sul.y - curva.y)).toBeLessThan(0.004);
    expect(Math.hypot(ps.sul.x - inteira.sul.x, ps.sul.y - inteira.sul.y)).toBeLessThan(1e-12);
    expect(Math.hypot(ps.norte.x - curva.x, ps.norte.y - curva.y)).toBeLessThan(0.004);
    // mesma intensidade de polo que a ferradura inteira (mesma seção)
    expect(pn.norte.q).toBeCloseTo(inteira.norte.q, 12);
    expect(pn.sul.q).toBeCloseTo(-inteira.norte.q, 12);
    // as peças em L: cada uma tem uma perna e metade da curva
    expect(contemPonto(ladoN, 0.02, -FERRADURA.braco)).toBe(true);
    expect(contemPonto(ladoN, 0.02, FERRADURA.braco)).toBe(false);
    expect(contemPonto(ladoN, FERRADURA.curvaX - FERRADURA.braco, -0.004)).toBe(true);
    expect(contemPonto(ladoS, FERRADURA.curvaX - FERRADURA.braco, 0.004)).toBe(true);
    expect(nomeDoPedaco(ladoN)).toBe('Pedaço da ferradura');
  });

  it('ferradura, só uma perna: pedaço reto com N na ponta e S na face do corte', () => {
    const ferradura = criarIma('ferradura', 0, 0, 0, 1);
    for (const corte of ['perna-norte', 'perna-sul']) {
      const [reto, resto] = quebrar(ferradura, corte, novoId).pedacos;
      expect(nomeDoPedaco(reto)).toBe('Pedaço reto da ferradura');
      const y = corte === 'perna-norte' ? -FERRADURA.braco : FERRADURA.braco;
      const xCorte = FERRADURA.pontaX - PERNA_FERRADURA / 2;
      // o pedaço reto é a ponta da perna, até o corte
      expect(contemPonto(reto, FERRADURA.pontaX - 0.005, y)).toBe(true);
      expect(contemPonto(reto, xCorte - 0.005, y)).toBe(false);
      expect(contemPonto(resto, xCorte - 0.005, y)).toBe(true);
      const p = polos(reto);
      const q = polos(resto);
      // reto: um N e um S, um em cada ponta, na mesma perna
      expect(Math.abs(p.norte.y - y)).toBeLessThan(0.006);
      expect(Math.abs(p.sul.y - y)).toBeLessThan(0.006);
      if (corte === 'perna-norte') {
        expect(p.norte.x).toBeGreaterThan(p.sul.x); // N na ponta, S no corte
        expect(Math.abs(q.norte.x - xCorte)).toBeLessThan(0.004); // o resto ganhou um N no corte
      } else {
        expect(p.sul.x).toBeGreaterThan(p.norte.x); // S na ponta, N no corte
        expect(Math.abs(q.sul.x - xCorte)).toBeLessThan(0.004);
      }
    }
    // só a ferradura inteira tem o corte das pernas
    const [pedaco] = quebrar(ferradura, 'atravessando', novoId).pedacos;
    expect(cortesDoIma(pedaco)).toEqual(['atravessando', 'ao-longo']);
  });

  it('ferradura ao longo dos polos: duas ferraduras finas, uma dentro da outra, com N e S nas mesmas pontas', () => {
    const ferradura = criarIma('ferradura', 0, 0, 0, 1);
    const inteira = polos(ferradura);
    const [dentro, fora] = quebrar(ferradura, 'ao-longo', novoId).pedacos;
    for (const p of [dentro, fora]) {
      const pp = polos(p);
      expect(pp.norte.y).toBeLessThan(0); // N na perna de cima, como a original
      expect(pp.sul.y).toBeGreaterThan(0);
      expect(pp.norte.q).toBeCloseTo(inteira.norte.q / 2, 12); // metade da seção
    }
    expect(polos(dentro).norte.y).toBeGreaterThan(polos(fora).norte.y);
    expect(contemPonto(dentro, 0.02, -FERRADURA.braco + 0.002)).toBe(true);
    expect(contemPonto(fora, 0.02, -FERRADURA.braco - 0.002)).toBe(true);
  });

  it('a linha tracejada de cada corte passa sobre o ímã', () => {
    for (const [tipo, corte] of casos) {
      const ima = criarIma(tipo, 0, 0, 0, 1);
      const pts = linhaDoCorte(ima, corte);
      expect(pts.length).toBeGreaterThanOrEqual(2);
      // o meio da linha está dentro do ímã
      const meio = pts[Math.floor(pts.length / 2)];
      const m = pts.length === 2 ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : meio;
      expect(contemPonto(ima, m.x, m.y), `${tipo} ${corte}`).toBe(true);
      // e as pontas ficam fora (a linha atravessa o ímã todo)
      expect(contemPonto(ima, pts[0].x, pts[0].y)).toBe(false);
      expect(contemPonto(ima, pts.at(-1).x, pts.at(-1).y)).toBe(false);
    }
  });

  it('ver por dentro: os domínios de cada tipo ficam dentro do ímã e apontam do S para o N', () => {
    for (const [tipo, corte] of casos) {
      const ima = criarIma(tipo, 0, 0, 0, 1);
      for (const p of [ima, ...quebrar(ima, corte, novoId).pedacos]) {
        const ds = dominiosDoIma(p, 0.005);
        expect(ds.length, `${tipo} ${corte}`).toBeGreaterThan(0);
        for (const d of ds) {
          const c = Math.cos(p.angulo);
          const s = Math.sin(p.angulo);
          expect(contemPonto(p, p.x + d.x * c - d.y * s, p.y + d.x * s + d.y * c)).toBe(true);
        }
      }
    }
    // ferradura: na perna do N, do Sul para o Norte é para +x; na do S, para −x
    const f = criarIma('ferradura', 0, 0, 0, 1);
    const ds = dominiosDoIma(f, 0.005);
    const pernaN = ds.find((d) => d.y < 0 && d.x > 0.02);
    const pernaS = ds.find((d) => d.y > 0 && d.x > 0.02);
    expect(Math.cos(pernaN.angulo)).toBeCloseTo(1, 12);
    expect(Math.cos(pernaS.angulo)).toBeCloseTo(-1, 12);
  });

  it('faltando um pedaço da ferradura, os outros se encaixam, mas não viram um ímã só', () => {
    const ferradura = criarIma('ferradura', 0, 0, 0, 1);
    const [a, b] = quebrar(ferradura, 'atravessando', novoId).pedacos;
    const [b1, b2] = quebrar(b, 'atravessando', novoId).pedacos;
    expect(pedacosDoGrupo([a, b1, b2], b1)).toHaveLength(3);
    expect(unirPedacos([a, b1], a, novoId())).toBeNull();
    const unido = unirPedacos([a, b1, b2], a, novoId());
    expect(unido.trecho).toBeUndefined();
    expect(unido.momento).toBeCloseTo(1, 12);
  });
});
