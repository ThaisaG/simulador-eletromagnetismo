/**
 * As fontes (Nunito e Fredoka) ficam no próprio projeto e usam
 * font-display: swap: o texto aparece logo com a fonte de reserva e troca
 * quando a fonte chega. O texto em HTML troca sozinho; o desenhado nos
 * canvas, não. Esta função chama `redesenhar` quando as fontes usadas nos
 * canvas terminam de carregar (só se ainda não estavam prontas).
 * Devolve uma função que cancela o aviso.
 */
export const FONTES_DOS_DESENHOS = ['400 12px Nunito', '600 12px Nunito', '700 12px Nunito'];

export function aoCarregarFontes(redesenhar) {
  const fontes = typeof document !== 'undefined' ? document.fonts : null;
  if (!fontes?.load) return () => {};
  if (FONTES_DOS_DESENHOS.every((f) => fontes.check(f))) return () => {};
  let ativo = true;
  Promise.all(FONTES_DOS_DESENHOS.map((f) => fontes.load(f)))
    .then(() => {
      if (ativo) redesenhar();
    })
    .catch(() => {}); // sem a fonte, fica a de reserva
  return () => {
    ativo = false;
  };
}
