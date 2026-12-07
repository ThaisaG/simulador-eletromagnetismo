import { describe, it, expect } from 'vitest';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { BARRA, comprimentoDaBarra, contemPonto, criarIma, montarFontes } from '../src/modulos/campo-magnetico/imas.js';
import {
  FRACAO_MINIMA,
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

  it('respeita o limite de objetos na tela e só quebra ímã em barra', () => {
    const barra2 = criarIma('barra');
    expect(podeQuebrar(barra2, MAX_OBJETOS_AO_QUEBRAR - 1).pode).toBe(true);
    expect(podeQuebrar(barra2, MAX_OBJETOS_AO_QUEBRAR).pode).toBe(false);
    expect(podeQuebrar(criarIma('disco'), 1).pode).toBe(false);
    expect(podeQuebrar(criarIma('ferradura'), 1).pode).toBe(false);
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
