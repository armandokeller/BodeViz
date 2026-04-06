<script lang="ts">
  import { createPoleZeroChart } from "$lib/visualization/poleZeroChart";
  import type { PoleZeroChartInstance } from "$lib/visualization/poleZeroChart";
  import type { TransferFunctionData, Complex } from "$lib/services/pyodideService";

  interface Props {
    data: TransferFunctionData | null;
    /** Chamado quando um polo/zero é arrastado para nova posição (drag end). */
    onDragEnd?: (newPoles: Complex[], newZeros: Complex[]) => void;
    /** Chamado ao entrar/sair de um polo ou zero (frequência de quebra em rad/s | null). */
    onHoverFrequency?: (frequency: number | null) => void;
  }

  let { data, onDragEnd, onHoverFrequency }: Props = $props();

  let chartEl: HTMLDivElement;

  $effect(() => {
    if (!data) return;

    const instance: PoleZeroChartInstance = createPoleZeroChart(chartEl, data, {
      onDragEnd,
      onHoverFrequency,
    });

    return () => {
      instance.destroy();
    };
  });
</script>

<div class="pole-zero-plot">
  <div class="chart-area" data-chart="pole-zero" bind:this={chartEl}></div>
</div>

<style>
  .pole-zero-plot {
    width: 100%;
  }

  .chart-area {
    width: 100%;
    height: 320px;
  }
</style>
