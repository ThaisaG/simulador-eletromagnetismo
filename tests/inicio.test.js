import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  APLICACOES,
  EXPERIMENTOS,
  LOGOS,
  MODULO_PRINCIPAL,
  NOME_DO_APP,
  PARA_O_PROFESSOR,
  PROXIMOS_MODULOS,
  RODAPE,
  SUBTITULO,
  textoDaCitacao,
} from '../src/paginas/conteudo.js';
import { NOMES_DOS_ICONES, icone } from '../src/paginas/icones.js';
import { CAIXA, IMA, caminhoSvg, linhasDoImaEmBarra, svgDoFundo } from '../src/paginas/fundo-campo.js';
import { CENAS, aplicarCena, ehCena } from '../src/modulos/campo-magnetico/cenas.js';

const ROTAS_QUE_EXISTEM = ['#/campo-magnetico', '#/campo-magnetico/ressonancia', '#/campo-magnetico/materiais'];

/** A rota abre uma página que existe (e, se tiver ?cena=, uma cena que existe). */
function rotaValida(rota) {
  const [caminho, consulta = ''] = rota.split('?');
  if (!ROTAS_QUE_EXISTEM.includes(caminho)) return false;
  const cena = new URLSearchParams(consulta).get('cena');
  return cena === null || ehCena(cena);
}

describe('Página inicial: textos', () => {
  it('tem o novo nome e o subtítulo, sem a frase do funcionamento offline', () => {
    expect(NOME_DO_APP).toBe('Laboratório de Magnetismo');
    expect(SUBTITULO).toBe('Experimentos virtuais para explorar ímãs, correntes e campos magnéticos.');
    expect(SUBTITULO).not.toMatch(/internet|celular/);
    expect(RODAPE).toBe('Projeto de pós-doutorado com apoio da FAPERN – PROFIS/UFERSA · Mossoró/RN');
  });

  it('o nome aparece no título da aba e no app instalável', () => {
    expect(readFileSync('index.html', 'utf8')).toContain('<title>Laboratório de Magnetismo</title>');
    expect(readFileSync('vite.config.js', 'utf8')).toContain("name: 'Laboratório de Magnetismo'");
  });

  it('o módulo principal é o Campo Magnético, com o botão "Entrar no laboratório"', () => {
    expect(MODULO_PRINCIPAL.titulo).toBe('Campo Magnético');
    expect(MODULO_PRINCIPAL.botao).toBe('Entrar no laboratório');
    expect(rotaValida(MODULO_PRINCIPAL.rota)).toBe(true);
    expect(PROXIMOS_MODULOS.map((m) => m.titulo)).toEqual(['Campo Elétrico', 'Indução Eletromagnética']);
  });
});

describe('Página inicial: cartões', () => {
  it('os seis experimentos abrem direto uma cena que existe', () => {
    expect(EXPERIMENTOS.map((e) => e.titulo)).toEqual([
      'Ímãs e bússolas',
      'Quebrar o ímã',
      'Fio, espira e solenoide',
      'Gaussímetro',
      'Campo da Terra',
      'Materiais no campo magnético',
    ]);
    for (const e of EXPERIMENTOS) expect(rotaValida(e.rota), e.titulo).toBe(true);
  });

  it('as aplicações: só a ressonância existe; as outras ficam "em breve"; Materiais saiu daqui', () => {
    expect(APLICACOES.map((a) => a.titulo)).toEqual([
      'Ressonância magnética',
      'Motor elétrico',
      'Eletroímã',
      'Alto-falante',
      'Campo da Terra no Nordeste',
    ]);
    const prontas = APLICACOES.filter((a) => a.rota);
    expect(prontas.map((a) => a.titulo)).toEqual(['Ressonância magnética']);
    for (const a of prontas) expect(rotaValida(a.rota)).toBe(true);
    expect(APLICACOES.some((a) => /Materiais/.test(a.titulo))).toBe(false);
  });

  it('para o professor: situações prontas e roteiros, ainda "em breve"', () => {
    expect(PARA_O_PROFESSOR.map((p) => p.titulo)).toEqual(['Situações prontas', 'Roteiros das atividades']);
    expect(PARA_O_PROFESSOR.every((p) => p.rota === null)).toBe(true);
  });

  it('todo cartão tem um ícone que existe, com texto alternativo', () => {
    const itens = [...EXPERIMENTOS, ...APLICACOES, ...PARA_O_PROFESSOR, ...PROXIMOS_MODULOS];
    for (const item of itens) {
      expect(NOMES_DOS_ICONES).toContain(item.icone);
      const svg = icone(item.icone, item.titulo);
      expect(svg).toContain('role="img"');
      expect(svg).toContain(`aria-label="${item.titulo}"`);
      expect(svg).toContain(`<title>${item.titulo}</title>`);
    }
    expect(() => icone('nao-existe', 'x')).toThrow();
  });
});

describe('Fundo do topo: linhas de campo do ímã em barra', () => {
  const linhas = linhasDoImaEmBarra();
  const n = { x: IMA.x + IMA.meio, y: IMA.y };
  const s = { x: IMA.x - IMA.meio, y: IMA.y };

  it('cada linha sai do polo N e termina no polo S ou fora do desenho', () => {
    expect(linhas.length).toBeGreaterThanOrEqual(10);
    for (const l of linhas) {
      const ini = l[0];
      const fim = l[l.length - 1];
      expect(Math.hypot(ini.x - n.x, ini.y - n.y)).toBeLessThan(7);
      const noS = Math.hypot(fim.x - s.x, fim.y - s.y) < 7;
      const fora = fim.x < 0 || fim.x > CAIXA.largura || fim.y < 0 || fim.y > CAIXA.altura;
      expect(noS || fora).toBe(true);
      for (const p of l) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
    }
  });

  it('as linhas são simétricas em relação ao eixo do ímã', () => {
    const fins = linhas.map((l) => l[l.length - 1]);
    const k = linhas.length - 1;
    for (let i = 0; i < linhas.length; i++) {
      expect(fins[i].x).toBeCloseTo(fins[k - i].x, 3);
      expect(fins[i].y - IMA.y).toBeCloseTo(-(fins[k - i].y - IMA.y), 3);
    }
  });

  it('o SVG é decorativo e leve', () => {
    const svg = svgDoFundo();
    expect(svg).toContain('aria-hidden="true"');
    expect(svg.length).toBeLessThan(40000);
    expect(caminhoSvg([{ x: 1, y: 2 }, { x: 3.04, y: 4 }])).toBe('M1 2L3 4');
  });

  it('a animação respeita "reduzir movimento"', () => {
    const css = readFileSync('src/estilo.css', 'utf8');
    const bloco = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(bloco).toMatch(/\.linhas-fundo path\s*{\s*animation: none/);
  });
});

describe('Cenas prontas do Campo Magnético', () => {
  const ids = () => {
    let b = 100;
    let g = 200;
    return { bussola: () => b++, gaussimetro: () => g++ };
  };
  const base = () => ({
    imas: [{ id: 1, tipo: 'barra', x: 0, y: 0, angulo: 0 }],
    bussolas: [],
    gaussimetros: [{ id: 1, x: 0.075, y: 0 }],
    mostrarGrade: true,
    mostrarLinhas: false,
    terra: { ligado: false, microtesla: 25 },
    verDentro: false,
  });

  it('cada cena cabe na tela do celular em pé e começa com um aviso', () => {
    for (const nome of Object.keys(CENAS)) {
      const e = base();
      const { aviso, selecao } = aplicarCena(e, nome, ids());
      expect(aviso, nome).toBeTruthy();
      for (const o of [...e.imas, ...e.bussolas, ...e.gaussimetros]) {
        expect(Math.abs(o.x), nome).toBeLessThanOrEqual(0.11);
        expect(Math.abs(o.y), nome).toBeLessThanOrEqual(0.11);
      }
      if (selecao) {
        const lista = selecao.tipo === 'ima' ? e.imas : e.gaussimetros;
        expect(lista.some((o) => o.id === selecao.id), nome).toBe(true);
      }
    }
  });

  it('montam o que cada experimento promete', () => {
    const cena = (nome) => {
      const e = base();
      return { e, ...aplicarCena(e, nome, ids()) };
    };
    const ib = cena('imas-bussolas');
    expect(ib.e.imas.map((i) => i.tipo)).toEqual(['barra']);
    expect(ib.e.bussolas.length).toBeGreaterThan(0);

    const q = cena('quebrar');
    expect(q.selecao.tipo).toBe('ima');
    expect(q.e.verDentro).toBe(true);

    const c = cena('correntes');
    expect(c.e.imas.map((i) => i.tipo).sort()).toEqual(['espira', 'fio', 'solenoide']);
    expect(c.e.mostrarLinhas).toBe(true);

    const g = cena('gaussimetro');
    expect(g.e.gaussimetros).toHaveLength(1);
    expect(g.selecao).toEqual({ tipo: 'gaussimetro', id: g.e.gaussimetros[0].id });

    const t = cena('terra');
    expect(t.e.terra.ligado).toBe(true);
    expect(t.e.imas).toHaveLength(0);
    expect(t.e.bussolas.length).toBeGreaterThan(0);
  });

  it('uma cena desconhecida não muda nada', () => {
    const e = base();
    expect(aplicarCena(e, 'nao-existe', ids())).toEqual({ aviso: null, selecao: null });
    expect(aplicarCena(e, null, ids())).toEqual({ aviso: null, selecao: null });
    expect(e).toEqual(base());
  });
});

describe('Página Sobre', () => {
  it('a citação traz autoria, título, endereço e DOI "em breve"', () => {
    const c = textoDaCitacao();
    expect(c).toMatch(/^JALES, Thaisa Grasielly de Morais\. Laboratório de Magnetismo/);
    expect(c).toContain('https://thaisag.github.io/simulador-eletromagnetismo/');
    expect(c).toContain('DOI: em breve.');
    expect(textoDaCitacao('10.1234/abc')).toContain('DOI: 10.1234/abc.');
  });

  it('há espaço para os logotipos da FAPERN e da UFERSA, ainda sem arquivo', () => {
    expect(LOGOS.map((l) => l.nome)).toEqual(['FAPERN', 'UFERSA']);
    expect(LOGOS.every((l) => l.arquivo === null)).toBe(true);
  });
});
