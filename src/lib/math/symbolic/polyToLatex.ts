/**
 * polyToLatex.ts
 *
 * Converte coeficientes polinomiais em strings LaTeX para exibição no MathLive.
 * Usado ao reconstruir a equação após arraste de polo/zero no plano s.
 */

import type { TransferFunctionData } from "$lib/services/pyodideService";

const EPSILON = 1e-9;

/** Arredonda para remover ruído de ponto flutuante. */
function round(v: number): number {
  return Math.round(v * 1e10) / 1e10;
}

/** Formata um coeficiente real positivo para LaTeX. */
function fmtCoeff(abs: number): string {
  const r = round(abs);
  if (Math.abs(r - Math.round(r)) < EPSILON) return String(Math.round(r));
  return parseFloat(r.toPrecision(4)).toString();
}

/**
 * Converte um array de coeficientes polinomiais (ordem decrescente) em LaTeX.
 *
 * Exemplos:
 *   [1, 1]    → "s + 1"
 *   [1, 2, 5] → "s^{2} + 2s + 5"
 *   [1, -3]   → "s - 3"
 */
export function polyToLatex(coeffs: number[]): string {
  const degree = coeffs.length - 1;
  const parts: string[] = [];

  for (let i = 0; i <= degree; i++) {
    const power = degree - i;
    const c = round(coeffs[i]);
    if (Math.abs(c) < EPSILON) continue;

    const abs = Math.abs(c);
    const neg = c < 0;
    const first = parts.length === 0;

    // Parte variável: s^{n}, s ou vazio
    const varStr =
      power === 0 ? "" : power === 1 ? "s" : `s^{${power}}`;

    // Parte do coeficiente (omite 1 multiplicando s^n)
    const coeffStr =
      power > 0 && abs === 1 ? "" : fmtCoeff(abs);

    const term = coeffStr + varStr || "0";

    if (first) {
      parts.push(neg ? `-${term}` : term);
    } else {
      parts.push(neg ? ` - ${term}` : ` + ${term}`);
    }
  }

  return parts.join("") || "0";
}

/**
 * Converte TransferFunctionData em LaTeX de fração.
 * Se o denominador for [1] (ganho puro), retorna só o numerador.
 */
export function tfDataToLatex(tf: TransferFunctionData): string {
  const numTex = polyToLatex(tf.num);
  const denTex = polyToLatex(tf.den);

  if (tf.den.length === 1 && Math.abs(round(tf.den[0]) - 1) < EPSILON) {
    return numTex;
  }

  return `\\frac{${numTex}}{${denTex}}`;
}
