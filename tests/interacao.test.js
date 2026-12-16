import { describe, it, expect } from 'vitest';
import { BARRA, criarIma } from '../src/modulos/campo-magnetico/imas.js';
import { criarCorrente } from '../src/modulos/campo-magnetico/correntes.js';
import { campoTotal } from '../src/modulos/campo-magnetico/fisica.js';
import { montarFontes } from '../src/modulos/campo-magnetico/fontes.js';
import {
  MESA,
  PERGUNTA_INTERACAO,
  RESPOSTA_INTERACAO,
  calcularForcas,
  campoDipoloSuave,
  polosNoMundo,
  centroDeMassa,
  contatosEntre,
  corpoDoIma,
  dipolosNoMundo,
  energiaDoPar,
  forcaEntreDipolos,
  massaDoIma,
  mensagemDoPar,
  passoMesa,
} from '../src/modulos/campo-magnetico/interacao.js';
import { quebrar } from '../src/modulos/campo-magnetico/quebrar.js';

let id = 5000;
const novoId = () => id++;
const K = 1e-7;

/** Roda a mesa até tudo parar (ou até `segundos`). */
function rodar(imas, opcoes = {}, segundos = 15) {
  const mov = new Map();
  let r;
  for (let t = 0; t < segundos; t += 1 / 60) {
    r = passoMesa(imas, mov, 1 / 60, opcoes);
    if (t > 0.1 && !r.movendo) break;
  }
  return { mov, ...r };
}

describe('Força entre dois dipolos', () => {
  const dipolo = (x, y, mx, my) => ({ x, y, mx, my });

  it('no mesmo eixo, polos opostos frente a frente se atraem', () => {
    // A em x = 0 com N para a direita; B em x = 5 cm, também com N para a
    // direita: o N de A fica de frente para o S de B
    const a = dipolo(0, 0, 1, 0);
    const b = dipolo(0.05, 0, 1, 0);
    const f = forcaEntreDipolos(b, a); // de a sobre b
    expect(f.fx).toBeLessThan(0); // b é puxado para a
    expect(Math.abs(f.fy)).toBeLessThan(1e-9);
    // e é a fórmula dos livros: F = 3μ0 m² / (2π r⁴)
    expect(f.fx).toBeCloseTo((-6 * K) / 0.05 ** 4, 6);
  });

  it('no mesmo eixo, polos iguais frente a frente se repelem', () => {
    const a = dipolo(0, 0, 1, 0); // N para a direita
    const b = dipolo(0.05, 0, -1, 0); // N para a esquerda: N com N
    const f = forcaEntreDipolos(b, a);
    expect(f.fx).toBeGreaterThan(0); // b é empurrado para longe
    expect(f.fx).toBeCloseTo((6 * K) / 0.05 ** 4, 6);
  });

  it('3ª lei de Newton: a força de A sobre B é igual e oposta à de B sobre A', () => {
    const a = dipolo(0.01, -0.02, 0.7, 0.4);
    const b = dipolo(0.06, 0.03, -0.2, 0.9);
    for (const eps of [0, 0.005]) {
      const fab = forcaEntreDipolos(b, a, eps);
      const fba = forcaEntreDipolos(a, b, eps);
      expect(fab.fx + fba.fx).toBeCloseTo(0, 12);
      expect(fab.fy + fba.fy).toBeCloseTo(0, 12);
    }
    // a energia do par é a mesma vista de um ou de outro
    expect(energiaDoPar(a, b, 0.003)).toBeCloseTo(energiaDoPar(b, a, 0.003), 15);
  });

  it('a suavização só muda o campo perto: longe é a fórmula do dipolo, perto não explode', () => {
    const b = dipolo(0, 0, 1, 0);
    const longe = campoDipoloSuave(b, 0.2, 0, 0.005);
    expect(Math.abs(longe.bx / ((2 * K) / 0.2 ** 3) - 1)).toBeLessThan(0.002);
    const perto = campoDipoloSuave(b, 1e-6, 0, 0.005);
    expect(Number.isFinite(perto.bx)).toBe(true);
    expect(Math.abs(perto.bx)).toBeLessThan(2); // T: finito, sem crescer sem limite
  });
});

describe('Forças e torques entre ímãs', () => {
  it('3ª lei de Newton entre ímãs de todos os tipos e pedaços: forças opostas e torque total nulo', () => {
    const imas = [
      criarIma('barra', 0, 0, 0.3, 1),
      criarIma('ferradura', 0.09, 0.04, 2, 1.2),
      criarIma('disco', -0.05, 0.07, -1, 0.5),
      ...quebrar(criarIma('barra', -0.06, -0.06, 1, 1), 'ao-longo', novoId).pedacos,
    ];
    const { porIma, pares } = calcularForcas(imas);
    let fx = 0;
    let fy = 0;
    let torque = 0;
    for (const ima of imas) {
      const f = porIma.get(ima);
      const c = centroDeMassa(ima);
      fx += f.fx;
      fy += f.fy;
      torque += f.tau + c.x * f.fy - c.y * f.fx; // em volta da origem
    }
    const escala = Math.max(...imas.map((i) => Math.hypot(porIma.get(i).fx, porIma.get(i).fy)));
    expect(Math.abs(fx)).toBeLessThan(1e-9 * escala + 1e-15);
    expect(Math.abs(fy)).toBeLessThan(1e-9 * escala + 1e-15);
    expect(Math.abs(torque)).toBeLessThan(1e-9);
    // em cada par, a força de A sobre B é oposta à de B sobre A
    const [a, b] = imas;
    const so = calcularForcas([a, b]);
    expect(so.porIma.get(a).fx).toBeCloseTo(-so.porIma.get(b).fx, 12);
    expect(so.porIma.get(a).fy).toBeCloseTo(-so.porIma.get(b).fy, 12);
    expect(pares).toHaveLength((imas.length * (imas.length - 1)) / 2);
  });

  it('dois ímãs em barra no mesmo eixo: N frente ao S se atraem, N frente ao N se repelem', () => {
    const a = criarIma('barra', 0, 0, 0, 1);
    const atrai = calcularForcas([a, criarIma('barra', 0.12, 0, 0, 1)]);
    expect(atrai.pares[0].radial).toBeLessThan(0);
    expect(mensagemDoPar(atrai.pares[0])).toBe('Polos opostos se atraem.');
    const repele = calcularForcas([a, criarIma('barra', 0.12, 0, Math.PI, 1)]);
    expect(repele.pares[0].radial).toBeGreaterThan(0);
    expect(mensagemDoPar(repele.pares[0])).toBe('Polos iguais se repelem.');
    // longe, a força é a do dipolo pontual (o ímã dividido em pedacinhos
    // vale o mesmo que um dipolo só)
    const longe = calcularForcas([a, criarIma('barra', 0.8, 0, 0, 1)]).porIma.get(a);
    expect(Math.abs(longe.fx / ((6 * K) / 0.8 ** 4) - 1)).toBeLessThan(0.03);
  });

  it('o ímã sente o campo da barra igual ao das bússolas e do gaussímetro (mesmo modelo)', () => {
    const barra = criarIma('barra', 0, 0, 0.2, 1);
    const B = (x, y) => campoTotal(montarFontes([barra]), x, y);
    const h = 1e-6;
    // disco: F = ∇(m·B) e τ = m × B com o campo desenhado da barra
    const disco = criarIma('disco', 0.07, 0.02, 2, 0.5);
    const m = { mx: 0.5 * Math.cos(2), my: 0.5 * Math.sin(2) };
    const mB = (x, y) => m.mx * B(x, y).bx + m.my * B(x, y).by;
    const f = calcularForcas([barra, disco]).porIma.get(disco);
    expect(f.fx).toBeCloseTo((mB(0.07 + h, 0.02) - mB(0.07 - h, 0.02)) / (2 * h), 9);
    expect(f.fy).toBeCloseTo((mB(0.07, 0.02 + h) - mB(0.07, 0.02 - h)) / (2 * h), 9);
    const b0 = B(0.07, 0.02);
    // (mais r × F: o centro de massa calculado fica a um fio do centro)
    const cm = centroDeMassa(disco);
    const rxF = (0.07 - cm.x) * f.fy - (0.02 - cm.y) * f.fx;
    expect(f.tau).toBeCloseTo(m.mx * b0.by - m.my * b0.bx + rxF, 9);
    // outra barra: F = Σ q·B nos polos espalhados pelas faces dela
    const outra = criarIma('barra', -0.03, 0.06, 1, 0.8);
    let fx = 0;
    let fy = 0;
    for (const c of polosNoMundo(outra)) {
      const b = B(c.x, c.y);
      fx += c.q * b.bx;
      fy += c.q * b.by;
    }
    const fo = calcularForcas([barra, outra]).porIma.get(outra);
    expect(fo.fx).toBeCloseTo(fx, 12);
    expect(fo.fy).toBeCloseTo(fy, 12);
  });

  it('a ordem da lista não muda as forças (cada par é calculado do mesmo jeito)', () => {
    const imas = [criarIma('barra', 0, 0, 0.3, 1), criarIma('barra', 0.1, 0.02, 2, 0.7), criarIma('disco', 0, 0.08, 1, 0.5)];
    const ida = calcularForcas(imas).porIma;
    const volta = calcularForcas([...imas].reverse()).porIma;
    for (const ima of imas) {
      expect(volta.get(ima).fx).toBeCloseTo(ida.get(ima).fx, 14);
      expect(volta.get(ima).fy).toBeCloseTo(ida.get(ima).fy, 14);
      expect(volta.get(ima).tau).toBeCloseTo(ida.get(ima).tau, 14);
    }
  });

  it('barras encostadas pelas faces: a força é a dos polos das faces, perto de μ0·M²·A/2', () => {
    // duas faces grandes e encostadas se puxam com F ≈ μ0·M²·A/2; com a
    // barra finita (as outras faces e as bordas), um pouco menos
    const a = criarIma('barra', 0, 0, 0, 1);
    const b = criarIma('barra', BARRA.comprimento, 0, 0, 1);
    const area = BARRA.largura * BARRA.espessura;
    const M = 1 / (BARRA.comprimento * area);
    const plano = (4 * Math.PI * 1e-7 * M * M * area) / 2;
    const f = calcularForcas([a, b]).porIma.get(b);
    expect(-f.fx / plano).toBeGreaterThan(0.3);
    expect(-f.fx / plano).toBeLessThan(1);
    expect(Math.abs(f.fy)).toBeLessThan(1e-9);
  });

  it('encostados, a força é grande mas finita (o modelo não explode)', () => {
    const a = criarIma('barra', 0, 0, 0, 1);
    const b = criarIma('barra', 0.08, 0, 0, 1);
    const f = calcularForcas([a, b]).porIma.get(b);
    expect(Number.isFinite(f.fx)).toBe(true);
    expect(f.fx).toBeLessThan(-0.05); // gruda forte (mais de 5 vezes o peso)
    expect(f.fx).toBeGreaterThan(-5);
  });

  it('a barra tem os polos N e S espalhados pelas faces, que somam o momento dela', () => {
    const ima = criarIma('barra', 0.02, 0.01, 0.8, 1.3);
    const cs = polosNoMundo(ima);
    expect(dipolosNoMundo(ima)).toEqual([]);
    expect(cs.reduce((s, c) => s + c.q, 0)).toBeCloseTo(0, 12); // N e S iguais
    const mx = cs.reduce((s, c) => s + c.q * (c.x - ima.x), 0);
    const my = cs.reduce((s, c) => s + c.q * (c.y - ima.y), 0);
    expect(Math.hypot(mx, my)).toBeCloseTo(1.3, 9);
    expect(Math.atan2(my, mx)).toBeCloseTo(0.8, 9);
    // os pedacinhos do polo Norte (q > 0) ficam na face da frente
    for (const c of cs) {
      const xl = (c.x - ima.x) * Math.cos(0.8) + (c.y - ima.y) * Math.sin(0.8);
      expect(Math.abs(xl)).toBeCloseTo(BARRA.comprimento / 2, 12);
      expect(Math.sign(xl)).toBe(Math.sign(c.q));
    }
  });

  it('o disco e a ferradura são divididos em pedacinhos que somam o momento deles', () => {
    for (const tipo of ['disco', 'ferradura']) {
      const ima = criarIma(tipo, 0.02, 0.01, 0.8, 1.3);
      const ds = dipolosNoMundo(ima);
      const mx = ds.reduce((s, d) => s + d.mx, 0);
      const my = ds.reduce((s, d) => s + d.my, 0);
      expect(Math.hypot(mx, my), tipo).toBeCloseTo(1.3, 9);
      expect(Math.atan2(my, mx), tipo).toBeCloseTo(tipo === 'ferradura' ? 0.8 - Math.PI / 2 : 0.8, 9);
    }
  });

  it('a massa de um pedaço é proporcional ao tamanho', () => {
    const barra = criarIma('barra');
    const [p] = quebrar(barra, 'atravessando', novoId).pedacos;
    expect(massaDoIma(p)).toBeCloseTo(massaDoIma(barra) / 2, 12);
    expect(massaDoIma(barra)).toBe(MESA.massa.barra);
    expect(corpoDoIma(barra).centro.x).toBeCloseTo(0, 6);
  });
});

describe('Movimento na mesa', () => {
  it('um ímã livre num campo uniforme gira até alinhar com o campo e não se desloca', () => {
    const ima = criarIma('barra', 0.01, -0.02, 0, 1);
    const uniforme = () => ({ bx: 0, by: 0.01 }); // 10 mT para +y
    const f = calcularForcas([ima], uniforme).porIma.get(ima);
    expect(Math.hypot(f.fx, f.fy)).toBeLessThan(1e-12); // campo uniforme: força nula
    expect(f.tau).toBeCloseTo(0.01, 9); // τ = m × B = 1 · 0,01
    const { movendo } = rodar([ima], { campoExterno: uniforme });
    expect(movendo).toBe(false);
    const ang = Math.atan2(Math.sin(ima.angulo), Math.cos(ima.angulo));
    expect(Math.abs(ang - Math.PI / 2)).toBeLessThan((3 * Math.PI) / 180);
    expect(ima.x).toBeCloseTo(0.01, 9);
    expect(ima.y).toBeCloseTo(-0.02, 9);
  });

  it('dois ímãs próximos com polos opostos se juntam, encostam, não se atravessam e param', () => {
    const a = criarIma('barra', 0, 0, 0, 1);
    const b = criarIma('barra', 0.12, 0.004, 0.15, 1);
    const { movendo } = rodar([a, b]);
    expect(movendo).toBe(false);
    expect(contatosEntre(a, b).length).toBeGreaterThan(0); // encostados
    // não se atravessam: a distância entre os centros é quase o comprimento
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(0.077);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.085);
    // e acabam alinhados (N de um encostado no S do outro)
    expect(Math.abs(Math.sin(b.angulo - a.angulo))).toBeLessThan(0.1);
  });

  it('ímã fixado não se move; os outros se movem', () => {
    const a = criarIma('barra', 0, 0, 0, 1);
    const b = criarIma('barra', 0.12, 0, 0, 1);
    rodar([a, b], { presos: new Set([a]) });
    expect(a.x).toBe(0);
    expect(a.angulo).toBe(0);
    expect(b.x).toBeLessThan(0.1);
  });

  it('longe um do outro, o atrito da mesa segura os ímãs', () => {
    const a = criarIma('barra', 0, 0, 0, 1);
    const b = criarIma('barra', 0.25, 0, 0, 1);
    rodar([a, b], {}, 2);
    expect(a.x).toBe(0);
    expect(b.x).toBe(0.25);
  });

  it('pedaços cortados atravessando os polos se atraem; ao longo dos polos se repelem', () => {
    const at = quebrar(criarIma('barra', 0, 0, 0, 1), 'atravessando', novoId);
    at.pedacos.forEach((p, k) => Object.assign(p, at.afastar[k]));
    const d0 = Math.hypot(at.pedacos[1].x - at.pedacos[0].x, at.pedacos[1].y - at.pedacos[0].y);
    rodar(at.pedacos);
    const d1 = Math.hypot(at.pedacos[1].x - at.pedacos[0].x, at.pedacos[1].y - at.pedacos[0].y);
    expect(d1).toBeLessThan(d0 - 0.005); // voltaram a se encostar
    expect(contatosEntre(at.pedacos[0], at.pedacos[1]).length).toBeGreaterThan(0);

    const al = quebrar(criarIma('barra', 0, 0, 0, 1), 'ao-longo', novoId);
    al.pedacos.forEach((p, k) => Object.assign(p, al.afastar[k]));
    const e0 = Math.hypot(al.pedacos[1].x - al.pedacos[0].x, al.pedacos[1].y - al.pedacos[0].y);
    rodar(al.pedacos);
    const e1 = Math.hypot(al.pedacos[1].x - al.pedacos[0].x, al.pedacos[1].y - al.pedacos[0].y);
    expect(e1).toBeGreaterThan(e0 + 0.02); // se afastaram
  });

  it('a corrente num fio empurra ou gira o ímã, e o fio não se move', () => {
    const fio = criarCorrente('fio', 0, 0, 0);
    const fontes = montarFontes([fio]);
    const campo = (x, y) => campoTotal(fontes, x, y);
    const ima = criarIma('disco', 0.03, 0, 0, 0.5);
    const f = calcularForcas([fio, ima], campo).porIma;
    expect(f.has(fio)).toBe(false); // correntes ficam paradas
    expect(Math.abs(f.get(ima).tau) + Math.hypot(f.get(ima).fx, f.get(ima).fy)).toBeGreaterThan(0);
  });

  it('não há torque nem força da Terra: só as fontes passadas contam', () => {
    const ima = criarIma('barra', 0, 0, 0.4, 1);
    const f = calcularForcas([ima]).porIma.get(ima);
    expect(f).toMatchObject({ fx: 0, fy: 0, tau: 0, rigidez: 0 });
  });

  it('a pergunta para pensar e a resposta são as combinadas', () => {
    expect(PERGUNTA_INTERACAO).toMatch(/^Se você soltar um ímã perto de outro/);
    expect(RESPOSTA_INTERACAO).toMatch(/^Depende da posição/);
    expect(RESPOSTA_INTERACAO).toMatch(/acabam grudados\.$/);
  });
});
