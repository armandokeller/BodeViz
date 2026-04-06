/**
 * transferFunction.ts
 *
 * Operações de reconstrução da Função de Transferência em TypeScript.
 *
 * Responsabilidade: dado um evento de arraste de assíntota (nova frequência),
 * actualizar os polos/zeros correspondentes e reconstruir os coeficientes
 * polinomiais num/den — sem precisar chamar o Pyodide.
 *
 * Os coeficientes reconstruídos são então passados ao engine_numeric para
 * recalcular a resposta em frequência.
 */

import type { TransferFunctionData, Complex } from "$lib/services/pyodideService";
import type { Asymptote } from "./asymptotes";

const EPSILON = 1e-9;

// ---------------------------------------------------------------------------
// Álgebra polinomial
// ---------------------------------------------------------------------------

/** Multiplica dois polinômios representados como arrays de coeficientes. */
function polyMul(a: number[], b: number[]): number[] {
  const result = new Array(a.length + b.length - 1).fill(0) as number[];
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      result[i + j] += a[i] * b[j];
    }
  }
  return result;
}

/**
 * Constrói o polinômio mônico cujas raízes são os valores fornecidos.
 *
 * Para cada raiz r (complexa), o fator é (s − r).
 * Pares conjugados (im > 0 e im < 0) são agrupados em um fator quadrático
 * de coeficientes reais: s² − 2·re·s + (re² + im²).
 *
 * @param roots - Raízes complexas (ex: polos ou zeros da TF).
 * @returns Coeficientes do polinômio em ordem decrescente de grau.
 */
export function polyFromRoots(roots: Complex[]): number[] {
  let poly: number[] = [1];
  const processed = new Set<number>();

  roots.forEach((r, i) => {
    if (processed.has(i)) return;
    processed.add(i);

    if (Math.abs(r.im) < EPSILON) {
      // Raiz real: fator (s − r.re) = [1, −r.re]
      poly = polyMul(poly, [1, -r.re]);
    } else if (r.im > 0) {
      // Metade superior do par conjugado: fator s² − 2·re·s + (re²+im²)
      poly = polyMul(poly, [1, -2 * r.re, r.re ** 2 + r.im ** 2]);
      // Marca o conjugado (im < 0) como já processado
      const conjIdx = roots.findIndex(
        (c, j) => !processed.has(j) &&
          Math.abs(c.re - r.re) < EPSILON &&
          Math.abs(c.im + r.im) < EPSILON
      );
      if (conjIdx >= 0) processed.add(conjIdx);
    }
    // im < 0 e não processado sozinho: caso impossível se dados são corretos
  });

  return poly;
}

// ---------------------------------------------------------------------------
// Atualização de frequência de quebra
// ---------------------------------------------------------------------------

/**
 * Dada uma assíntota arrastada para `newFrequency`, actualiza os polos ou
 * zeros correspondentes e reconstrói os coeficientes polinomiais da TF.
 *
 * Regras de escalonamento:
 * - Polo/zero real: re_novo = −newFrequency (mantém im = 0)
 * - Par complexo conjugado: escala re e im proporcionalmente
 *   (ratio = newFrequency / oldFrequency), preservando o amortecimento ζ
 *
 * O coeficiente líder original (num[0] e den[0]) é preservado para manter
 * o ganho de alta frequência da função.
 *
 * @param tf           - Dados actuais da função de transferência.
 * @param asymptote    - Assíntota que foi arrastada.
 * @param newFrequency - Nova frequência de quebra em rad/s.
 * @returns Novo TransferFunctionData com polos/zeros e coeficientes actualizados.
 */
export function updateAsymptoteFrequency(
  tf: TransferFunctionData,
  asymptote: Asymptote,
  newFrequency: number
): TransferFunctionData {
  const ratio = newFrequency / asymptote.frequency;

  const scalePoints = (points: Complex[]): Complex[] =>
    points.map((p) => {
      const freq = Math.sqrt(p.re ** 2 + p.im ** 2);
      if (Math.abs(freq - asymptote.frequency) > EPSILON) return p;
      return { re: p.re * ratio, im: p.im * ratio };
    });

  const newPoles = asymptote.type === "pole" ? scalePoints(tf.poles) : tf.poles;
  const newZeros = asymptote.type === "zero" ? scalePoints(tf.zeros) : tf.zeros;

  // Reconstrói polinômios mônicos a partir das novas raízes
  const monicNum = polyFromRoots(newZeros);
  const monicDen = polyFromRoots(newPoles);

  // Preserva coeficientes líderes originais (mantém ganho de alta frequência)
  const numScale = tf.num[0];
  const denScale = tf.den[0];

  return {
    num: monicNum.map((c) => c * numScale),
    den: monicDen.map((c) => c * denScale),
    poles: newPoles,
    zeros: newZeros,
  };
}
