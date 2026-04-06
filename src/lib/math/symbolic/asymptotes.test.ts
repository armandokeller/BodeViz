import { describe, it, expect } from "vitest";
import { computeAsymptotes } from "./asymptotes";
import type { TransferFunctionData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Helpers de construção de TransferFunctionData
// ---------------------------------------------------------------------------

function tf(
  poles: Array<{ re: number; im: number }>,
  zeros: Array<{ re: number; im: number }>
): TransferFunctionData {
  return { num: [], den: [], poles, zeros };
}

const REAL = (re: number) => ({ re, im: 0 });
const COMPLEX = (re: number, im: number) => ({ re, im });

// ---------------------------------------------------------------------------
// Propriedade draggable
// ---------------------------------------------------------------------------

describe("propriedade draggable", () => {
  it("todas as assíntotas têm draggable: true", () => {
    const result = computeAsymptotes(tf([REAL(-1)], []));
    result.forEach((a) => expect(a.draggable).toBe(true));
  });
});

// ---------------------------------------------------------------------------
// Polos reais
// ---------------------------------------------------------------------------

describe("polo real", () => {
  it("gera uma assíntota com type 'pole'", () => {
    const [a] = computeAsymptotes(tf([REAL(-1)], []));
    expect(a.type).toBe("pole");
  });

  it("frequência = módulo do polo", () => {
    const [a] = computeAsymptotes(tf([REAL(-5)], []));
    expect(a.frequency).toBeCloseTo(5, 5);
  });

  it("slope = -20 dB/dec para polo real simples", () => {
    const [a] = computeAsymptotes(tf([REAL(-1)], []));
    expect(a.slope).toBe(-20);
  });

  it("dois polos reais distintos geram duas assíntotas", () => {
    const result = computeAsymptotes(tf([REAL(-1), REAL(-10)], []));
    expect(result).toHaveLength(2);
  });

  it("assíntotas ordenadas por frequência crescente", () => {
    const result = computeAsymptotes(tf([REAL(-10), REAL(-1)], []));
    expect(result[0].frequency).toBeLessThan(result[1].frequency);
  });
});

// ---------------------------------------------------------------------------
// Polos complexos conjugados
// ---------------------------------------------------------------------------

describe("par de polos complexos conjugados", () => {
  it("gera UMA assíntota (não duas)", () => {
    const result = computeAsymptotes(
      tf([COMPLEX(-1, 2), COMPLEX(-1, -2)], [])
    );
    expect(result).toHaveLength(1);
  });

  it("slope = -40 dB/dec para par complexo", () => {
    const [a] = computeAsymptotes(
      tf([COMPLEX(-1, 2), COMPLEX(-1, -2)], [])
    );
    expect(a.slope).toBe(-40);
  });

  it("frequência = módulo do polo complexo (ωn)", () => {
    // |-1 + 2j| = sqrt(1 + 4) = sqrt(5) ≈ 2.236
    const [a] = computeAsymptotes(
      tf([COMPLEX(-1, 2), COMPLEX(-1, -2)], [])
    );
    expect(a.frequency).toBeCloseTo(Math.sqrt(5), 5);
  });
});

// ---------------------------------------------------------------------------
// Zeros reais
// ---------------------------------------------------------------------------

describe("zero real", () => {
  it("gera assíntota com type 'zero'", () => {
    const [a] = computeAsymptotes(tf([], [REAL(-5)]));
    expect(a.type).toBe("zero");
  });

  it("slope = +20 dB/dec para zero real simples", () => {
    const [a] = computeAsymptotes(tf([], [REAL(-5)]));
    expect(a.slope).toBe(20);
  });

  it("frequência = módulo do zero", () => {
    const [a] = computeAsymptotes(tf([], [REAL(-3)]));
    expect(a.frequency).toBeCloseTo(3, 5);
  });
});

// ---------------------------------------------------------------------------
// Zeros complexos conjugados
// ---------------------------------------------------------------------------

describe("par de zeros complexos conjugados", () => {
  it("gera UMA assíntota com slope +40 dB/dec", () => {
    const result = computeAsymptotes(
      tf([], [COMPLEX(-1, 2), COMPLEX(-1, -2)])
    );
    expect(result).toHaveLength(1);
    expect(result[0].slope).toBe(40);
  });
});

// ---------------------------------------------------------------------------
// Casos especiais
// ---------------------------------------------------------------------------

describe("casos especiais", () => {
  it("polo na origem (integrador) é ignorado", () => {
    const result = computeAsymptotes(tf([REAL(0)], []));
    expect(result).toHaveLength(0);
  });

  it("zero na origem é ignorado", () => {
    const result = computeAsymptotes(tf([], [{ re: 0, im: 0 }]));
    expect(result).toHaveLength(0);
  });

  it("sem polos e sem zeros retorna array vazio", () => {
    expect(computeAsymptotes(tf([], []))).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Caso combinado
// ---------------------------------------------------------------------------

describe("combinação polo + zero", () => {
  it("H(s) = (s+1)/(s+10): um zero em 1 e um polo em 10", () => {
    const result = computeAsymptotes(tf([REAL(-10)], [REAL(-1)]));
    expect(result).toHaveLength(2);

    const zero = result.find((a) => a.type === "zero")!;
    const pole = result.find((a) => a.type === "pole")!;

    expect(zero.frequency).toBeCloseTo(1, 5);
    expect(zero.slope).toBe(20);
    expect(pole.frequency).toBeCloseTo(10, 5);
    expect(pole.slope).toBe(-20);
  });
});
