<script lang="ts">
  import { createBodeChart } from "$lib/visualization/bodeChart";
  import type { BodeChartInstance, FreqUnit } from "$lib/visualization/bodeChart";
  import type { BodeData } from "$lib/services/pyodideService";

  interface Props {
    data: BodeData | null;
    freqUnit?: FreqUnit;
    /** Frequência (rad/s) a destacar com linha vertical nos dois panels. null = sem marcador. */
    highlightFrequency?: number | null;
  }

  let { data, freqUnit = "rad/s", highlightFrequency = null }: Props = $props();

  let magnitudeEl: HTMLDivElement;
  let phaseEl: HTMLDivElement;
  let chartInstance = $state<BodeChartInstance | null>(null);

  // Cria/destrói o chart quando data ou freqUnit mudam
  $effect(() => {
    if (!data) return;

    const inst = createBodeChart(magnitudeEl, phaseEl, data, { freqUnit });
    chartInstance = inst;

    return () => {
      inst.destroy();
      chartInstance = null;
    };
  });

  // Atualiza o marcador de frequência de forma independente (sem recriar o board)
  $effect(() => {
    chartInstance?.setFrequencyMarker(highlightFrequency ?? null);
  });
</script>

<div class="bode-plot">
  <div class="chart-block">
    <div class="chart-area" data-chart="magnitude" bind:this={magnitudeEl}></div>
  </div>
  <div class="chart-block">
    <div class="chart-area" data-chart="phase" bind:this={phaseEl}></div>
  </div>
</div>

<style>
  .bode-plot {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
  }

  .chart-block {
    position: relative;
    width: 100%;
  }

  .chart-area {
    width: 100%;
    height: 280px;
  }

  :global(.jxgbox) {
    border-radius: 6px;
  }
</style>
