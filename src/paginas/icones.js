/**
 * Ícones da página inicial, em SVG (leves e nítidos em qualquer tela).
 * Cada ícone tem um texto alternativo (role="img" + aria-label + <title>).
 */

const N = '#c62828'; // polo norte
const S = '#1f4e8c'; // polo sul

/** Ímã em barra deitado, com o S à esquerda e o N à direita. */
const barra = (x, y, w, h) =>
  `<rect x="${x}" y="${y}" width="${w / 2}" height="${h}" fill="${S}"/>` +
  `<rect x="${x + w / 2}" y="${y}" width="${w / 2}" height="${h}" fill="${N}"/>`;

const DESENHOS = {
  'campo-magnetico': `
    <path d="M10 24 C10 8 38 8 38 24 M10 24 C10 40 38 40 38 24 M6 24 C4 0 44 0 42 24 M6 24 C4 48 44 48 42 24" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/>
    ${barra(12, 20, 24, 8)}`,
  'campo-eletrico': `
    <circle cx="24" cy="24" r="8" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <path d="M20 24h8M24 20v8" stroke="currentColor" stroke-width="2.5"/>
    <path d="M24 12V4M24 36v8M12 24H4M36 24h8M15.5 15.5 10 10M32.5 32.5 38 38M32.5 15.5 38 10M15.5 32.5 10 38" stroke="currentColor" stroke-width="2"/>`,
  inducao: `
    <path d="M14 14v20M18 14v20M22 14v20M26 14v20M30 14v20" stroke="currentColor" stroke-width="2.5"/>
    <path d="M10 14h24M10 34h24" stroke="currentColor" stroke-width="1.5"/>
    <path d="M36 10a14 14 0 0 1 0 28" fill="none" stroke="currentColor" stroke-width="2"/><path d="m33 35 3 3 3-4" fill="none" stroke="currentColor" stroke-width="2"/>`,
  'imas-bussolas': `
    ${barra(6, 8, 36, 10)}
    <circle cx="24" cy="34" r="11" fill="#fff" stroke="currentColor" stroke-width="2"/>
    <path d="M24 34 34 34 24 31.5Z" fill="${N}"/><path d="M24 34 14 34 24 36.5Z" fill="#9e9e9e"/>`,
  quebrar: `
    <rect x="3" y="19" width="10" height="10" fill="${S}"/><rect x="13" y="19" width="8" height="10" fill="${N}"/>
    <rect x="27" y="19" width="8" height="10" fill="${S}"/><rect x="35" y="19" width="10" height="10" fill="${N}"/>
    <path d="M24 10v6M24 32v6" stroke="currentColor" stroke-width="2" stroke-dasharray="2 2"/>`,
  correntes: `
    <path d="M8 34c0-8 4-8 4 0s4 8 4 0 4-8 4 0 4 8 4 0 4-8 4 0 4 8 4 0 4-8 4 0" fill="none" stroke="#b3541e" stroke-width="2.5" transform="translate(0 -10)"/>
    <path d="M4 24h4M40 24h4" stroke="#b3541e" stroke-width="2.5"/>
    <path d="M10 38h28" stroke="currentColor" stroke-width="2"/><path d="m33 34 5 4-5 4" fill="none" stroke="currentColor" stroke-width="2"/>`,
  gaussimetro: `
    <rect x="4" y="8" width="24" height="30" rx="4" fill="#fff" stroke="currentColor" stroke-width="2"/>
    <rect x="8" y="12" width="16" height="9" rx="1.5" fill="#cfe3c2" stroke="currentColor" stroke-width="1.2"/>
    <path d="M10 18h3M15 18h3" stroke="currentColor" stroke-width="1.6"/>
    <path d="M28 30c6 0 6 6 12 6" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="38" y="33" width="7" height="6" rx="1.5" fill="currentColor"/>`,
  terra: `
    <circle cx="24" cy="26" r="16" fill="#d7ecf7" stroke="currentColor" stroke-width="2"/>
    <path d="M14 18c4 0 5 4 9 3s3 5 7 5M18 34c2-3 6-2 7-5M30 14c0 3 4 4 6 6" fill="none" stroke="#2e7d32" stroke-width="2"/>
    <path d="M24 2 20 9h8Z" fill="${N}"/>`,
  materiais: `
    <path d="M6 4h36" stroke="currentColor" stroke-width="2.5"/>
    <path d="M12 4v22M24 4v26M36 4v18" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="12" cy="30" r="5" fill="#78909c"/><circle cx="24" cy="34" r="5" fill="#e09a4f"/><circle cx="36" cy="26" r="5" fill="#bdbdbd"/>`,
  ressonancia: `
    <circle cx="24" cy="22" r="17" fill="#fff" stroke="currentColor" stroke-width="2.5"/>
    <circle cx="24" cy="22" r="8" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M4 42h40" stroke="currentColor" stroke-width="2.5"/><path d="M14 30h26" stroke="#b3541e" stroke-width="3"/>`,
  motor: `
    <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="6" y="18" width="6" height="12" fill="${N}"/><rect x="36" y="18" width="6" height="12" fill="${S}"/>
    <rect x="16" y="20" width="16" height="8" fill="none" stroke="#b3541e" stroke-width="2.5" transform="rotate(-30 24 24)"/>
    <path d="M30 10a16 16 0 0 1 6 6" fill="none" stroke="currentColor" stroke-width="2"/><path d="m33 16 3 0 0-3" fill="none" stroke="currentColor" stroke-width="2"/>`,
  eletroima: `
    <rect x="8" y="21" width="30" height="6" fill="#90a4ae"/>
    <path d="M12 18v12M16 18v12M20 18v12M24 18v12M28 18v12M32 18v12" stroke="#b3541e" stroke-width="2.5"/>
    <path d="M12 30v8h8M32 30v8h-6" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <rect x="20" y="35" width="6" height="6" fill="currentColor"/><circle cx="43" cy="24" r="3" fill="#78909c"/>`,
  'alto-falante': `
    <path d="M6 18h8l12-10v32L14 30H6Z" fill="#fff" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <path d="M31 17a9 9 0 0 1 0 14M36 12a16 16 0 0 1 0 24" fill="none" stroke="currentColor" stroke-width="2"/>`,
  nordeste: `
    <path d="M24 44S10 28 10 18a14 14 0 0 1 28 0c0 10-14 26-14 26Z" fill="#fff" stroke="currentColor" stroke-width="2"/>
    <circle cx="24" cy="18" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <path d="M24 18 22 18 24 11Z" fill="${N}"/><path d="M24 18 26 18 24 25Z" fill="#9e9e9e"/>`,
  situacoes: `
    <rect x="9" y="7" width="30" height="36" rx="3" fill="#fff" stroke="currentColor" stroke-width="2"/>
    <rect x="17" y="3" width="14" height="8" rx="2" fill="currentColor"/>
    ${barra(15, 18, 18, 6)}
    <path d="m16 33 4 4 8-8" fill="none" stroke="#2e7d32" stroke-width="2.5"/>`,
  roteiros: `
    <path d="M11 4h20l8 8v32H11Z" fill="#fff" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <path d="M31 4v8h8" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M16 20h18M16 26h18M16 32h12M16 38h15" stroke="currentColor" stroke-width="1.8"/>`,
};

/** Nomes dos ícones disponíveis. */
export const NOMES_DOS_ICONES = Object.keys(DESENHOS);

/** SVG do ícone `nome`, com o texto alternativo `alt`. */
export function icone(nome, alt) {
  const desenho = DESENHOS[nome];
  if (!desenho) throw new Error(`Ícone desconhecido: ${nome}`);
  const texto = alt.replace(/[<>&"]/g, '');
  return `<svg class="icone" viewBox="0 0 48 48" width="48" height="48" role="img" aria-label="${texto}" focusable="false"><title>${texto}</title>${desenho}</svg>`;
}
