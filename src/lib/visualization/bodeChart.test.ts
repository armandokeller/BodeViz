import { describe, it, expect, vi, beforeEach } from "vitest";
import type { BodeData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Mock JSXGraph — não tem DOM real no jsdom
// vi.hoisted garante que mockBoard existe antes do factory hoisted do vi.mock
// ---------------------------------------------------------------------------

const { mockBoard } = vi.hoisted(() => {
  const mockBoard = {
    create: vi.fn().mockReturnValue({}),
    removeObject: vi.fn(),
    update: vi.fn(),
  };
  return { mockBoard };
});

vi.mock("jsxgraph", () => ({
  default: {
    JSXGraph: {
      initBoard: vi.fn().mockReturnValue(mockBoard),
      freeBoard: vi.fn(),
    },
  },
}));

import JXG from "jsxgraph";
import { createBodeChart, updateBodeChart } from "./bodeChart";

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------

const SAMPLE_DATA: BodeData = {
  frequencies: [0.01, 0.1, 1.0, 10.0, 100.0],
  magnitude_db: [0.0, -0.04, -3.01, -20.04, -40.0],
  phase_deg: [-0.57, -5.71, -45.0, -84.29, -89.43],
};

const makeMagnitudeEl = () => document.createElement("div");
const makePhaseEl = () => document.createElement("div");

// ---------------------------------------------------------------------------
// createBodeChart
// ---------------------------------------------------------------------------

describe("createBodeChart", () => {
  beforeEach(() => vi.clearAllMocks());

  it("inicializa dois boards JSXGraph (magnitude e fase)", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    expect(JXG.JSXGraph.initBoard).toHaveBeenCalledTimes(2);
  });

  it("retorna instância com propriedades magnitude e phase", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    expect(instance).toHaveProperty("magnitude");
    expect(instance).toHaveProperty("phase");
  });

  it("cria curva de magnitude no board de magnitude", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    expect(curveCalls.length).toBeGreaterThanOrEqual(1);
  });

  it("aplica transformação log10 às frequências (eixo log)", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    const xData: number[] = curveCalls[0][1][0];
    // log10(0.01)=-2, log10(1)=0, log10(100)=2
    expect(xData[0]).toBeCloseTo(Math.log10(0.01), 5);
    expect(xData[2]).toBeCloseTo(Math.log10(1.0), 5);
    expect(xData[4]).toBeCloseTo(Math.log10(100.0), 5);
  });

  it("usa magnitude_db como coordenadas Y no board de magnitude", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    const yMag: number[] = curveCalls[0][1][1];
    expect(yMag).toEqual(SAMPLE_DATA.magnitude_db);
  });

  it("usa phase_deg como coordenadas Y no board de fase", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    const yPhase: number[] = curveCalls[1][1][1];
    expect(yPhase).toEqual(SAMPLE_DATA.phase_deg);
  });
});

// ---------------------------------------------------------------------------
// destroy
// ---------------------------------------------------------------------------

describe("destroy", () => {
  beforeEach(() => vi.clearAllMocks());

  it("libera os dois boards ao destruir a instância", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    instance.destroy();
    expect(JXG.JSXGraph.freeBoard).toHaveBeenCalledTimes(2);
  });
});

// ---------------------------------------------------------------------------
// updateBodeChart
// ---------------------------------------------------------------------------

describe("updateBodeChart", () => {
  beforeEach(() => vi.clearAllMocks());

  it("remove a curva antiga e cria uma nova com dados atualizados", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    vi.clearAllMocks();

    const newData: BodeData = {
      ...SAMPLE_DATA,
      magnitude_db: SAMPLE_DATA.magnitude_db.map((v) => v - 6),
    };

    updateBodeChart(instance, newData);
    expect(mockBoard.create).toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Unidade Hz
// ---------------------------------------------------------------------------

describe("freqUnit Hz", () => {
  beforeEach(() => vi.clearAllMocks());

  it("divide frequências por 2π ao usar Hz", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA, { freqUnit: "Hz" });
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    const xData: number[] = curveCalls[0][1][0];
    // 1.0 rad/s → Hz: log10(1/(2π))
    expect(xData[2]).toBeCloseTo(Math.log10(1.0 / (2 * Math.PI)), 5);
  });

  it("eixo rad/s não aplica escala Hz", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA, { freqUnit: "rad/s" });
    const curveCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "curve");
    const xData: number[] = curveCalls[0][1][0];
    expect(xData[2]).toBeCloseTo(Math.log10(1.0), 5);
  });
});

// ---------------------------------------------------------------------------
// Labels de eixo
// ---------------------------------------------------------------------------

describe("labels de eixo", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria label 'Magnitude [dB]' no board de magnitude", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const textCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "text");
    const labels = textCalls.map((c) => c[1][2]);
    expect(labels).toContain("Magnitude [dB]");
  });

  it("cria label 'Fase [°]' no board de fase", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const textCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "text");
    const labels = textCalls.map((c) => c[1][2]);
    expect(labels).toContain("Fase [°]");
  });

  it("label x mostra 'Frequência [rad/s]' por padrão", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    const textCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "text");
    const labels = textCalls.map((c) => c[1][2]);
    expect(labels.filter((l) => l === "Frequência [rad/s]").length).toBeGreaterThanOrEqual(1);
  });

  it("label x mostra 'Frequência [Hz]' quando freqUnit é Hz", () => {
    createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA, { freqUnit: "Hz" });
    const textCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "text");
    const labels = textCalls.map((c) => c[1][2]);
    expect(labels.filter((l) => l === "Frequência [Hz]").length).toBeGreaterThanOrEqual(1);
  });
});

// ---------------------------------------------------------------------------
// 8.2 — setFrequencyMarker
// ---------------------------------------------------------------------------

describe("setFrequencyMarker", () => {
  beforeEach(() => vi.clearAllMocks());

  it("instância expõe setFrequencyMarker()", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    expect(typeof instance.setFrequencyMarker).toBe("function");
  });

  it("cria dois segmentos (um por panel) ao receber uma frequência", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    vi.clearAllMocks();

    instance.setFrequencyMarker(10);

    const segCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "segment");
    expect(segCalls).toHaveLength(2);
  });

  it("segmento é colocado em x = log10(freq)", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    vi.clearAllMocks();

    instance.setFrequencyMarker(10);

    const [, coords] = mockBoard.create.mock.calls.find((c) => c[0] === "segment")!;
    const x = coords[0][0]; // [[x, y_bottom], [x, y_top]]
    expect(x).toBeCloseTo(Math.log10(10), 5);
  });

  it("remove os segmentos anteriores ao chamar com null", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    instance.setFrequencyMarker(10);
    vi.clearAllMocks();

    instance.setFrequencyMarker(null);

    expect(mockBoard.removeObject).toHaveBeenCalledTimes(2);
    const segCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "segment");
    expect(segCalls).toHaveLength(0);
  });

  it("substitui o marcador anterior ao receber nova frequência", () => {
    const instance = createBodeChart(makeMagnitudeEl(), makePhaseEl(), SAMPLE_DATA);
    instance.setFrequencyMarker(10);
    vi.clearAllMocks();

    instance.setFrequencyMarker(100);

    expect(mockBoard.removeObject).toHaveBeenCalledTimes(2); // remove os anteriores
    const segCalls = mockBoard.create.mock.calls.filter((c) => c[0] === "segment");
    expect(segCalls).toHaveLength(2); // cria novos
  });
});

