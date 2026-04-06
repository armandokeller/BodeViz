import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/svelte";
import type { StepData } from "$lib/services/pyodideService";
import StepPlot from "./StepPlot.svelte";

// ---------------------------------------------------------------------------
// Mock stepChart
// ---------------------------------------------------------------------------

const { mockDestroy } = vi.hoisted(() => ({ mockDestroy: vi.fn() }));

vi.mock("$lib/visualization/stepChart", () => ({
  createStepChart: vi.fn().mockReturnValue({ destroy: mockDestroy }),
}));

import { createStepChart } from "$lib/visualization/stepChart";

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------

const SAMPLE_DATA: StepData = {
  time: [0, 1, 2, 3],
  response: [0, 0.632, 0.865, 0.950],
};

// ---------------------------------------------------------------------------
// Testes
// ---------------------------------------------------------------------------

describe("StepPlot", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renderiza o container do gráfico", () => {
    const { container } = render(StepPlot, { props: { data: null } });
    expect(container.querySelector("[data-chart='step']")).not.toBeNull();
  });

  it("não chama createStepChart quando data é null", async () => {
    render(StepPlot, { props: { data: null } });
    await Promise.resolve();
    expect(createStepChart).not.toHaveBeenCalled();
  });

  it("chama createStepChart quando data é fornecida", async () => {
    render(StepPlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    expect(createStepChart).toHaveBeenCalledTimes(1);
  });

  it("passa o elemento DOM correto para createStepChart", async () => {
    const { container } = render(StepPlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    const el = container.querySelector("[data-chart='step']");
    expect((createStepChart as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe(el);
  });

  it("passa os dados corretos para createStepChart", async () => {
    render(StepPlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    expect((createStepChart as ReturnType<typeof vi.fn>).mock.calls[0][1]).toEqual(SAMPLE_DATA);
  });

  it("chama destroy ao desmontar o componente", async () => {
    const { unmount } = render(StepPlot, { props: { data: SAMPLE_DATA } });
    await Promise.resolve();
    unmount();
    expect(mockDestroy).toHaveBeenCalled();
  });
});
