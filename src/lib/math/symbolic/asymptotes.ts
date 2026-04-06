/**
 * asymptotes.ts
 *
 * Computa as assíntotas do Diagrama de Bode (magnitude) a partir dos
 * polos e zeros de uma função de transferência.
 *
 * Cada assíntota representa uma frequência de quebra onde a inclinação
 * da curva de magnitude muda em múltiplos de ±20 dB/dec.
 *
 * Regras:
 *   - Polo real:             slope −20 dB/dec, frequency = |polo|
 *   - Par complexo conjugado de polos: slope −40 dB/dec, frequency = ωn = |polo|
 *   - Zero real:             slope +20 dB/dec, frequency = |zero|
 *   - Par complexo conjugado de zeros: slope +40 dB/dec, frequency = ωn
 *   - Polos/zeros na origem (integradores/diferenciadores) são ignorados
 *     pois não produzem frequência de quebra finita.
 */

import type { TransferFunctionData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Tipo público
// ---------------------------------------------------------------------------

export interface Asymptote {
  /** Origem da assíntota: polo ou zero da função de transferência. */
  type: "pole" | "zero";
  /** Frequência de quebra em rad/s. */
  frequency: number;
  /** Variação de inclinação em dB/décade nesta frequência. */
  slope: number;
  /** Todas as assíntotas são arrastáveis (Tarefa 4.3). */
  draggable: true;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const EPSILON = 1e-9;

function magnitude(re: number, im: number): number {
  return Math.sqrt(re ** 2 + im ** 2);
}

function isAtOrigin(re: number, im: number): boolean {
  return magnitude(re, im) < EPSILON;
}

/**
 * Extrai assíntotas de um array de polos ou zeros.
 * Pares conjugados (im > 0 com conjugado im < 0) produzem uma única
 * assíntota com slope dobrado; valores reais (im ≈ 0) produzem uma
 * assíntota individual.
 */
function extractAsymptotes(
  points: Array<{ re: number; im: number }>,
  type: "pole" | "zero",
  slopeUnit: number // +20 para zeros, -20 para polos
): Asymptote[] {
  const result: Asymptote[] = [];

  for (const p of points) {
    if (isAtOrigin(p.re, p.im)) continue;

    if (Math.abs(p.im) < EPSILON) {
      // Polo/zero real
      result.push({
        type,
        frequency: magnitude(p.re, p.im),
        slope: slopeUnit,
        draggable: true,
      });
    } else if (p.im > 0) {
      // Metade superior do par conjugado — conta pelo par inteiro (slope ×2)
      result.push({
        type,
        frequency: magnitude(p.re, p.im),
        slope: slopeUnit * 2,
        draggable: true,
      });
    }
    // im < 0: metade inferior do conjugado — já contada acima, ignorar
  }

  return result;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Computa todas as assíntotas de magnitude do Diagrama de Bode para uma
 * função de transferência, ordenadas por frequência crescente.
 *
 * @param tf - Dados da função de transferência (saída de parseTransferFunction).
 * @returns  Array de assíntotas ordenado por frequência.
 */
export function computeAsymptotes(tf: TransferFunctionData): Asymptote[] {
  const poleAsymptotes = extractAsymptotes(tf.poles, "pole", -20);
  const zeroAsymptotes = extractAsymptotes(tf.zeros, "zero", 20);

  return [...poleAsymptotes, ...zeroAsymptotes].sort(
    (a, b) => a.frequency - b.frequency
  );
}
