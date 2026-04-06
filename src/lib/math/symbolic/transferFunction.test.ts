import { describe, it, expect } from "vitest";
import { polyFromRoots, updateAsymptoteFrequency } from "./transferFunction";
import type { TransferFunctionData } from "$lib/services/pyodideService";
import type { Asymptote } from "./asymptotes";

// ---------------------------------------------------------------------------
// polyFromRoots
// ---------------------------------------------------------------------------

describe("polyFromRoots", () => {
  it("array vazio retorna polinômio [1]", () => {
    expect(polyFromRoots([])).toEqual([1]);
  });

  it("raiz real em -1 → (s+1) = [1, 1]", () => {
    expect(polyFromRoots([{ re: -1, im: 0 }])).toEqual([1, 1]);
  });

  it("raiz real em -2 → (s+2) = [1, 2]", () => {
    expect(polyFromRoots([{ re: -2, im: 0 }])).toEqual([1, 2]);
  });

  it("duas raízes reais -1 e -2 → (s+1)(s+2) = [1, 3, 2]", () => {
    expect(polyFromRoots([{ re: -1, im: 0 }, { re: -2, im: 0 }])).toEqual([1, 3, 2]);
  });

  it("par conjugado -1±2j → s²+2s+5 = [1, 2, 5]", () => {
    const result = polyFromRoots([{ re: -1, im: 2 }, { re: -1, im: -2 }]);
    expect(result[0]).toBeCloseTo(1);
    expect(result[1]).toBeCloseTo(2);
    expect(result[2]).toBeCloseTo(5);
  });

  it("par conjugado -1±1j → s²+2s+2 = [1, 2, 2]", () => {
    const result = polyFromRoots([{ re: -1, im: 1 }, { re: -1, im: -1 }]);
    expect(result).toHaveLength(3);
    expect(result[0]).toBeCloseTo(1);
    expect(result[1]).toBeCloseTo(2);
    expect(result[2]).toBeCloseTo(2);
  });
});

// ---------------------------------------------------------------------------
// updateAsymptoteFrequency
// ---------------------------------------------------------------------------

const asym = (type: "pole" | "zero", freq: number): Asymptote => ({
  type,
  frequency: freq,
  slope: type === "pole" ? -20 : 20,
  draggable: true,
});

function makeTF(
  poles: Array<{ re: number; im: number }>,
  zeros: Array<{ re: number; im: number }>,
  num: number[],
  den: number[]
): TransferFunctionData {
  return { num, den, poles, zeros };
}

describe("updateAsymptoteFrequency — polo real", () => {
  // H(s) = 1/(s+1), polo em s=-1 (freq=1)
  const tf = makeTF([{ re: -1, im: 0 }], [], [1], [1, 1]);
  const a = asym("pole", 1);

  it("polo move para nova frequência", () => {
    const updated = updateAsymptoteFrequency(tf, a, 5);
    const pole = updated.poles[0];
    expect(Math.sqrt(pole.re ** 2 + pole.im ** 2)).toBeCloseTo(5);
  });

  it("polo no eixo real mantém im = 0", () => {
    const updated = updateAsymptoteFrequency(tf, a, 5);
    expect(updated.poles[0].im).toBeCloseTo(0);
  });

  it("novo re do polo = -nova_freq", () => {
    const updated = updateAsymptoteFrequency(tf, a, 5);
    expect(updated.poles[0].re).toBeCloseTo(-5);
  });

  it("den reconstruído corresponde ao novo polo: (s+5) = [1, 5]", () => {
    const updated = updateAsymptoteFrequency(tf, a, 5);
    expect(updated.den[0]).toBeCloseTo(1);
    expect(updated.den[1]).toBeCloseTo(5);
  });

  it("coeficiente líder do num é preservado", () => {
    const updated = updateAsymptoteFrequency(tf, a, 5);
    expect(updated.num[0]).toBeCloseTo(tf.num[0]);
  });
});

describe("updateAsymptoteFrequency — par complexo de polos", () => {
  // H(s) = 1/(s²+2s+5), par em -1±2j (ωn = √5 ≈ 2.236)
  const wn = Math.sqrt(5);
  const tf = makeTF(
    [{ re: -1, im: 2 }, { re: -1, im: -2 }],
    [],
    [1],
    [1, 2, 5]
  );
  const a = asym("pole", wn);

  it("novo ωn = frequência arrastada", () => {
    const newWn = 10;
    const updated = updateAsymptoteFrequency(tf, a, newWn);
    const p = updated.poles[0];
    expect(Math.sqrt(p.re ** 2 + p.im ** 2)).toBeCloseTo(newWn, 3);
  });

  it("amortecimento ζ = -re/ωn é preservado", () => {
    const oldZeta = -tf.poles[0].re / wn;
    const newWn = 10;
    const updated = updateAsymptoteFrequency(tf, a, newWn);
    const newZeta = -updated.poles[0].re / newWn;
    expect(newZeta).toBeCloseTo(oldZeta, 5);
  });

  it("conjugado espelhado corretamente", () => {
    const updated = updateAsymptoteFrequency(tf, a, 10);
    expect(updated.poles[0].im).toBeCloseTo(-updated.poles[1].im, 5);
    expect(updated.poles[0].re).toBeCloseTo(updated.poles[1].re, 5);
  });
});

describe("updateAsymptoteFrequency — zero real", () => {
  // H(s) = (s+1)/(s+10), zero em -1 (freq=1), polo em -10 (freq=10)
  const tf = makeTF(
    [{ re: -10, im: 0 }],
    [{ re: -1, im: 0 }],
    [1, 1],
    [1, 10]
  );
  const a = asym("zero", 1);

  it("zero move para nova frequência", () => {
    const updated = updateAsymptoteFrequency(tf, a, 3);
    expect(Math.abs(updated.zeros[0].re)).toBeCloseTo(3);
  });

  it("polo não é alterado", () => {
    const updated = updateAsymptoteFrequency(tf, a, 3);
    expect(updated.poles[0].re).toBeCloseTo(-10);
  });

  it("num reconstruído: (s+3) com coeficiente líder original", () => {
    const updated = updateAsymptoteFrequency(tf, a, 3);
    expect(updated.num[0]).toBeCloseTo(tf.num[0]);
    expect(updated.num[1]).toBeCloseTo(3);
  });
});
