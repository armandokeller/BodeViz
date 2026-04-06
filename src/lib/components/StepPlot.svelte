<script lang="ts">
  import { createStepChart } from "$lib/visualization/stepChart";
  import type { StepChartInstance } from "$lib/visualization/stepChart";
  import type { StepData } from "$lib/services/pyodideService";

  interface Props {
    /** Dados da resposta ao degrau. Null enquanto não há sistema definido. */
    data: StepData | null;
  }

  let { data }: Props = $props();

  let chartEl: HTMLDivElement;

  $effect(() => {
    if (!data) return;

    const instance: StepChartInstance = createStepChart(chartEl, data);

    return () => {
      instance.destroy();
    };
  });
</script>

<div class="step-plot">
  <div class="chart-area" data-chart="step" bind:this={chartEl}></div>
</div>

<style>
  .step-plot {
    width: 100%;
  }

  .chart-area {
    width: 100%;
    height: 260px;
  }
</style>
