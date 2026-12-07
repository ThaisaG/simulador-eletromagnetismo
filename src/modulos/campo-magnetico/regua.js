/**
 * Régua com escala em centímetros.
 *
 * A régua é descrita por { x, y, angulo, comprimentoCm }: (x, y) é a
 * posição da marca "0" (em metros) e o ângulo é a direção da régua.
 */

/** Espaço mínimo, em pixels, entre marcas e entre números. */
const MIN_MARCA_PX = 5;
const MIN_ROTULO_PX = 24;

/**
 * Escolhe o espaçamento das marcas para a escala atual, de modo que
 * elas não fiquem amontoadas em telas pequenas.
 *
 * @param {number} escala pixels por metro
 * @returns {{passoMarcaCm:number, passoMeiaCm:number|null, passoRotuloCm:number}}
 */
export function escolherMarcas(escala) {
  const pxPorCm = escala / 100;
  const passoMarcaCm = [0.1, 0.5, 1].find((p) => p * pxPorCm >= MIN_MARCA_PX) ?? 1;
  const passoRotuloCm = [1, 2, 5, 10].find((p) => p * pxPorCm >= MIN_ROTULO_PX) ?? 10;
  return { passoMarcaCm, passoRotuloCm };
}

/**
 * Lista das marcas da régua, do 0 ao comprimento total.
 * Cada marca: { cm, tamanho: 'grande'|'media'|'pequena', rotulo: string|null }.
 */
export function marcasRegua(escala, comprimentoCm) {
  const { passoMarcaCm, passoRotuloCm } = escolherMarcas(escala);
  const marcas = [];
  const n = Math.round(comprimentoCm / passoMarcaCm);
  for (let i = 0; i <= n; i++) {
    // evita erros de arredondamento (0,1 + 0,2 ≠ 0,3)
    const cm = Math.round(i * passoMarcaCm * 10) / 10;
    const inteiro = Math.abs(cm - Math.round(cm)) < 1e-9;
    const meio = Math.abs(cm * 2 - Math.round(cm * 2)) < 1e-9;
    marcas.push({
      cm,
      tamanho: inteiro ? 'grande' : meio ? 'media' : 'pequena',
      rotulo: inteiro && Math.round(cm) % passoRotuloCm === 0 ? String(Math.round(cm)) : null,
    });
  }
  return marcas;
}

/** Comprimento da régua (cm inteiros) que cabe na largura visível. */
export function comprimentoRegua(larguraVisivelM) {
  return Math.max(5, Math.min(20, Math.floor(larguraVisivelM * 100 * 0.7)));
}
