/**
 * Força magnética (N) sobre um ímã (ou pedaço) devida aos outros, com o
 * mesmo cálculo da simulação (interacao.js), que usa o mesmo modelo de
 * ímã do campo desenhado e medido.
 */
import { calcularForcas } from '../src/modulos/campo-magnetico/interacao.js';

export function forcaEntre(ima, outros) {
  const { fx, fy } = calcularForcas([ima, ...outros]).porIma.get(ima);
  return { fx, fy };
}
