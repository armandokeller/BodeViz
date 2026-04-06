import { describe, it, expect, vi, beforeEach } from "vitest";
import type { StepData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Mock JSXGraph
// ---------------------------------------------------------------------------

const { mockBoard } = vi.hoisted(() => ({
  mockBoard: { create: vi.fn().mockReturnValue({}), update: vi.fn() },
}));

vi.mock("jsxgraph", () => ({
  default: {
    JSXGraph: {
      initBoard: vi.fn().mockReturnValue(mockBoard),
      freeBoard: vi.fn(),
    },
  },
}));

import JXG from "jsxgraph";
import { createStepChart } from "./stepChart";

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------

const SAMPLE_DATA: StepData = {
  time: [0, 1, 2, 3, 4, 5],
  response: [0, 0.632, 0.865, 0.950, 0.982, 0.993],
};

const makeEl = () => document.createElement("div");

// ---------------------------------------------------------------------------
// createStepChart — inicialização
// ---------------------------------------------------------------------------

describe("createStepChart — inicialização", () => {
  beforeEach(() => vi.clearAllMocks());

  it("inicializa um board JSXGraph", () => {
    createStepChart(makeEl(), SAMPLE_DATA);
    expect(JXG.JSXGraph.initBoard).toHaveBeenCalledTimes(1);
  });

  it("retorna instância com destroy()", () => {
    const instance = createStepChart(makeEl(), SAMPLE_DATA);
    expect(typeof instance.destroy).toBe("function");
  });

  it("destroy() libera o board", () => {
    const instance = createStepChart(makeEl(), SAMPLE_DATA);
    instance.destroy();
    expect(JXG.JSXGraph.freeBoard).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Curva de resposta
// ---------------------------------------------------------------------------

describe("curva de resposta ao degrau", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria uma curva com os dados de tempo e resposta", () => {
    createStepChart(makeEl(), SAMPLE_DATA);
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    expect(curveCalls.length).toBeGreaterThanOrEqual(1);
  });

  it("usa time como coordenadas X da curva", () => {
    createStepChart(makeEl(), SAMPLE_DATA);
    const [, [xData]] = mockBoard.create.mock.calls.find((c) => c[0] === "curve")!;
    expect(xData).toEqual(SAMPLE_DATA.time);
  });

  it("usa response como coordenadas Y da curva", () => {
    createStepChart(makeEl(), SAMPLE_DATA);
    const [, [, yData]] = mockBoard.create.mock.calls.find((c) => c[0] === "curve")!;
    expect(yData).toEqual(SAMPLE_DATA.response);
  });
});

// ---------------------------------------------------------------------------
// Labels de eixo
// ---------------------------------------------------------------------------

describe("labels de eixo", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria label 'Amplitude' no eixo Y", () => {
    createStepChart(makeEl(), SAMPLE_DATA);
    const textCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "text");
    const labels = textCalls.map((c) => c[1][2]);
    expect(labels).toContain("Amplitude");
  });

  it("cria label 't [s]' no eixo X", () => {
    createStepChart(makeEl(), SAMPLE_DATA);
    const textCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "text");
    const labels = textCalls.map((c) => c[1][2]);
    expect(labels).toContain("t [s]");
  });
});
