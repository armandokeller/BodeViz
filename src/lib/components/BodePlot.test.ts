import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/svelte";
import type { BodeData } from "$lib/services/pyodideService";
import BodePlot from "./BodePlot.svelte";

// ---------------------------------------------------------------------------
// Mock bodeChart
// ---------------------------------------------------------------------------

const { mockSetFrequencyMarker, mockDestroy } = vi.hoisted(() => ({
  mockSetFrequencyMarker: vi.fn(),
  mockDestroy: vi.fn(),
}));

vi.mock("$lib/visualization/bodeChart", () => ({
  createBodeChart: vi.fn().mockReturnValue({
    destroy: mockDestroy,
    magnitude: {},
    phase: {},
    setFrequencyMarker: mockSetFrequencyMarker,
  }),
  updateBodeChart: vi.fn(),
}));

import { createBodeChart } from "$lib/visualization/bodeChart";

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------

const SAMPLE_DATA: BodeData = {
  frequencies: [0.01, 1.0, 100.0],
  magnitude_db: [0.0, -3.01, -40.0],
  phase_deg: [-0.57, -45.0, -89.4],
};

// ---------------------------------------------------------------------------
// Testes de renderização básica
// ---------------------------------------------------------------------------

describe("BodePlot", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renderiza container para o gráfico de magnitude", () => {
    const { container } = render(BodePlot, { props: { data: null } });
    expect(container.querySelector("[data-chart='magnitude']")).not.toBeNull();
  });

  it("renderiza container para o gráfico de fase", () => {
    const { container } = render(BodePlot, { props: { data: null } });
    expect(container.querySelector("[data-chart='phase']")).not.toBeNull();
  });

  it("não chama createBodeChart quando data é null", () => {
    render(BodePlot, { props: { data: null } });
    expect(createBodeChart).not.toHaveBeenCalled();
  });

  it("chama createBodeChart quando data é fornecida", async () => {
    render(BodePlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    expect(createBodeChart).toHaveBeenCalledTimes(1);
  });

  it("passa os containers corretos para createBodeChart", async () => {
    const { container } = render(BodePlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    const [magnitudeEl, phaseEl] = (createBodeChart as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(container.contains(magnitudeEl)).toBe(true);
    expect(container.contains(phaseEl)).toBe(true);
  });

  it("passa freqUnit 'Hz' para createBodeChart", async () => {
    render(BodePlot, { props: { data: SAMPLE_DATA, freqUnit: "Hz" } });
    await Promise.resolve();
    const config = (createBodeChart as ReturnType<typeof vi.fn>).mock.calls[0][3];
    expect(config?.freqUnit).toBe("Hz");
  });

  it("usa freqUnit 'rad/s' por padrão", async () => {
    render(BodePlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    const config = (createBodeChart as ReturnType<typeof vi.fn>).mock.calls[0][3];
    expect(config?.freqUnit).toBe("rad/s");
  });
});

// ---------------------------------------------------------------------------
// 8.2 — Cross highlight via highlightFrequency
// ---------------------------------------------------------------------------

describe("highlightFrequency", () => {
  beforeEach(() => vi.clearAllMocks());

  it("chama setFrequencyMarker com a frequência quando highlightFrequency é definido", async () => {
    render(BodePlot, { props: { data: SAMPLE_DATA, highlightFrequency: 10 } });
    await Promise.resolve();
    await Promise.resolve(); // segundo effect
    expect(mockSetFrequencyMarker).toHaveBeenCalledWith(10);
  });

  it("chama setFrequencyMarker com null quando highlightFrequency não é passado", async () => {
    render(BodePlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    await Promise.resolve();
    expect(mockSetFrequencyMarker).toHaveBeenCalledWith(null);
  });
});
