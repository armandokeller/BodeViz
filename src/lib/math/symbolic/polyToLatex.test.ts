import { describe, it, expect } from "vitest";
import { polyToLatex, tfDataToLatex } from "./polyToLatex";
import type { TransferFunctionData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// polyToLatex
// ---------------------------------------------------------------------------

describe("polyToLatex — constante", () => {
  it("[1] → '1'", () => expect(polyToLatex([1])).toBe("1"));
  it("[3] → '3'", () => expect(polyToLatex([3])).toBe("3"));
  it("[-2] → '-2'", () => expect(polyToLatex([-2])).toBe("-2"));
});

describe("polyToLatex — grau 1", () => {
  it("[1, 1] → 's + 1'", () => expect(polyToLatex([1, 1])).toBe("s + 1"));
  it("[1, 5] → 's + 5'", () => expect(polyToLatex([1, 5])).toBe("s + 5"));
  it("[1, -3] → 's - 3'", () => expect(polyToLatex([1, -3])).toBe("s - 3"));
  it("[2, 6] → '2s + 6'", () => expect(polyToLatex([2, 6])).toBe("2s + 6"));
  it("[1, 0] → 's'", () => expect(polyToLatex([1, 0])).toBe("s"));
});

describe("polyToLatex — grau 2", () => {
  it("[1, 2, 5] → 's^{2} + 2s + 5'", () =>
    expect(polyToLatex([1, 2, 5])).toBe("s^{2} + 2s + 5"));
  it("[1, 0, 4] → 's^{2} + 4' (sem termo médio zero)", () =>
    expect(polyToLatex([1, 0, 4])).toBe("s^{2} + 4"));
  it("[1, -2, 1] → 's^{2} - 2s + 1'", () =>
    expect(polyToLatex([1, -2, 1])).toBe("s^{2} - 2s + 1"));
});

describe("polyToLatex — coeficiente unitário", () => {
  it("coef 1 em s^n não é mostrado: [1, 1] → 's + 1', não '1s + 1'", () =>
    expect(polyToLatex([1, 1])).toBe("s + 1"));
  it("coef 1 em s^2: [1, 0, 0] → 's^{2}'", () =>
    expect(polyToLatex([1, 0, 0])).toBe("s^{2}"));
});

// ---------------------------------------------------------------------------
// tfDataToLatex
// ---------------------------------------------------------------------------

function tf(
  num: number[],
  den: number[]
): TransferFunctionData {
  return { num, den, poles: [], zeros: [] };
}

describe("tfDataToLatex", () => {
  it("1/(s+1) → \\frac{1}{s + 1}", () =>
    expect(tfDataToLatex(tf([1], [1, 1]))).toBe("\\frac{1}{s + 1}"));

  it("(s+1)/(s+10) → \\frac{s + 1}{s + 10}", () =>
    expect(tfDataToLatex(tf([1, 1], [1, 10]))).toBe("\\frac{s + 1}{s + 10}"));

  it("denominador [1] (ganho puro): retorna só numerador", () =>
    expect(tfDataToLatex(tf([3], [1]))).toBe("3"));

  it("1/(s²+2s+5) → \\frac{1}{s^{2} + 2s + 5}", () =>
    expect(tfDataToLatex(tf([1], [1, 2, 5]))).toBe("\\frac{1}{s^{2} + 2s + 5}"));
});
