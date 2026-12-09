import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/estilo.css', 'utf8');
const faces = css.match(/@font-face\s*{[^}]*}/g) ?? [];

/** Todos os arquivos .js de src (recursivo). */
function arquivosJs(dir = 'src') {
  return readdirSync(dir).flatMap((n) => {
    const p = `${dir}/${n}`;
    if (statSync(p).isDirectory()) return arquivosJs(p);
    return p.endsWith('.js') ? [p] : [];
  });
}

describe('Fontes Fredoka (títulos) e Nunito (texto)', () => {
  it('os arquivos WOFF2 estão no projeto, só os pesos usados, com a licença', () => {
    const arquivos = readdirSync('src/fontes').sort();
    expect(arquivos).toEqual([
      'OFL-Fredoka.txt',
      'OFL-Nunito.txt',
      'fredoka-latin-700-normal.woff2',
      'nunito-latin-400-italic.woff2',
      'nunito-latin-400-normal.woff2',
      'nunito-latin-600-normal.woff2',
      'nunito-latin-700-normal.woff2',
    ]);
    for (const a of arquivos.filter((n) => n.endsWith('.woff2'))) {
      const bytes = readFileSync(`src/fontes/${a}`);
      expect(bytes.subarray(0, 4).toString('latin1')).toBe('wOF2'); // é WOFF2 de verdade
      expect(bytes.length).toBeLessThan(40_000);
    }
  });

  it('cada @font-face aponta para um arquivo local, com font-display: swap', () => {
    expect(faces).toHaveLength(5);
    for (const f of faces) {
      expect(f).toMatch(/font-display: swap/);
      const url = f.match(/url\('\.\/(fontes\/[^']+\.woff2)'\) format\('woff2'\)/);
      expect(url, f).not.toBeNull();
      expect(statSync(`src/${url[1]}`).isFile()).toBe(true);
    }
    // nada vem da internet
    expect(css).not.toMatch(/fonts\.googleapis|fonts\.gstatic|@import/);
    expect(readFileSync('index.html', 'utf8')).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });

  it('títulos em Fredoka, o resto em Nunito, sempre com uma fonte de reserva sans-serif', () => {
    expect(css).toMatch(/--fonte-texto: Nunito,[^;]*sans-serif;/);
    expect(css).toMatch(/--fonte-titulo: Fredoka,[^;]*sans-serif;/);
    expect(css).toMatch(/h1,\s*h2,\s*h3\s*{\s*font-family: var\(--fonte-titulo\);/);
    expect(css).toMatch(/button,\s*input,\s*select,\s*textarea\s*{\s*font-family: inherit;/);
  });

  it('os textos desenhados nos canvas (gaussímetro, gráficos, rótulos) usam a Nunito', () => {
    for (const arq of arquivosJs()) {
      const fonte = readFileSync(arq, 'utf8');
      const usos = [...fonte.matchAll(/\.font = [`'"]([^`'"]+)[`'"]/g)].map((m) => m[1]);
      for (const u of usos) {
        // o "i" de informação (Georgia) é um ícone, não texto
        if (u.includes('Georgia')) continue;
        expect(u, `${arq}: ${u}`).toMatch(/Nunito, system-ui, sans-serif$/);
      }
    }
  });

  it('as fontes entram no cache para funcionar sem internet', () => {
    expect(readFileSync('vite.config.js', 'utf8')).toMatch(/globPatterns: \['\*\*\/\*\.\{[^}]*woff2[^}]*\}'\]/);
  });
});
