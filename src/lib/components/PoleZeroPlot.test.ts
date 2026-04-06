import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/svelte";
import type { TransferFunctionData } from "$lib/services/pyodideService";
import PoleZeroPlot from "./PoleZeroPlot.svelte";

// ---------------------------------------------------------------------------
// Mock poleZeroChart
// ---------------------------------------------------------------------------

const { mockDestroy } = vi.hoisted(() => ({ mockDestroy: vi.fn() }));

vi.mock("$lib/visualization/poleZeroChart", () => ({
  createPoleZeroChart: vi.fn().mockReturnValue({ destroy: mockDestroy }),
}));

import { createPoleZeroChart } from "$lib/visualization/poleZeroChart";

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------

const SAMPLE_TF: TransferFunctionData = {
  num: [1],
  den: [1, 1],
  poles: [{ re: -1, im: 0 }],
  zeros: [],
};

// ---------------------------------------------------------------------------
// Testes
// ---------------------------------------------------------------------------

describe("PoleZeroPlot", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renderiza o container do plano s", () => {
    const { container } = render(PoleZeroPlot, { props: { data: null } });
    expect(container.querySelector("[data-chart='pole-zero']")).not.toBeNull();
  });

  it("não chama createPoleZeroChart quando data é null", async () => {
    render(PoleZeroPlot, { props: { data: null } });
    await Promise.resolve();
    expect(createPoleZeroChart).not.toHaveBeenCalled();
  });

  it("chama createPoleZeroChart quando data é fornecida", async () => {
    render(PoleZeroPlot, { props: { data: SAMPLE_TF } });
    await Promise.resolve();
    expect(createPoleZeroChart).toHaveBeenCalledTimes(1);
  });

  it("passa o elemento DOM correto para createPoleZeroChart", async () => {
    const { container } = render(PoleZeroPlot, { props: { data: SAMPLE_TF } });
    await Promise.resolve();
    const el = container.querySelector("[data-chart='pole-zero']");
    expect((createPoleZeroChart as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe(el);
  });

  it("passa os dados de transferência para createPoleZeroChart", async () => {
    render(PoleZeroPlot, { props: { data: SAMPLE_TF } });
    await Promise.resolve();
    expect((createPoleZeroChart as ReturnType<typeof vi.fn>).mock.calls[0][1]).toEqual(SAMPLE_TF);
  });

  it("passa onDragEnd nas opções para createPoleZeroChart", async () => {
    const onDragEnd = vi.fn();
    render(PoleZeroPlot, { props: { data: SAMPLE_TF, onDragEnd } });
    await Promise.resolve();
    const opts = (createPoleZeroChart as ReturnType<typeof vi.fn>).mock.calls[0][2];
    expect(opts.onDragEnd).toBe(onDragEnd);
  });

  it("passa onHoverFrequency nas opções para createPoleZeroChart", async () => {
    const onHoverFrequency = vi.fn();
    render(PoleZeroPlot, { props: { data: SAMPLE_TF, onHoverFrequency } });
    await Promise.resolve();
    const opts = (createPoleZeroChart as ReturnType<typeof vi.fn>).mock.calls[0][2];
    expect(opts.onHoverFrequency).toBe(onHoverFrequency);
  });

  it("chama destroy ao desmontar o componente", async () => {
    const { unmount } = render(PoleZeroPlot, { props: { data: SAMPLE_TF } });
    await Promise.resolve();
    unmount();
    expect(mockDestroy).toHaveBeenCalled();
  });
});
