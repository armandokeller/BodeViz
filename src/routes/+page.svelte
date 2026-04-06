<script lang="ts">
  import { onMount } from "svelte";
  import MathInput from "$lib/components/MathInput.svelte";
  import BodePlot from "$lib/components/BodePlot.svelte";
  import PoleZeroPlot from "$lib/components/PoleZeroPlot.svelte";
  import StepPlot from "$lib/components/StepPlot.svelte";
  import {
    initPyodide,
    parseTransferFunction,
    computeBode,
    computeStepResponse,
  } from "$lib/services/pyodideService";
  import type { BodeData, StepData, TransferFunctionData } from "$lib/services/pyodideService";
  import type { FreqUnit } from "$lib/visualization/bodeChart";
  import { computeAsymptotes } from "$lib/math/symbolic/asymptotes";
  import type { Asymptote } from "$lib/math/symbolic/asymptotes";
  import { polyFromRoots } from "$lib/math/symbolic/transferFunction";
  import { tfDataToLatex } from "$lib/math/symbolic/polyToLatex";

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------

  type AppStatus = "loading" | "ready" | "error";

  let status = $state<AppStatus>("loading");
  let loadingMessage = $state("Inicializando motor matemático, aguarde...");
  let darkMode = $state(false);
  let freqUnit = $state<FreqUnit>("rad/s");
  let latex = $state(String.raw`\frac{1}{s+1}`);
  let bodeData = $state<BodeData | null>(null);
  let stepData = $state<StepData | null>(null);
  let tfData = $state<TransferFunctionData | null>(null);
  let asymptotes = $state<Asymptote[]>([]);
  let hoveredFrequency = $state<number | null>(null);
  let parseError = $state<string | null>(null);
  let computing = $state(false);

  // ---------------------------------------------------------------------------
  // Tema
  // ---------------------------------------------------------------------------

  $effect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
  });

  // ---------------------------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------------------------

  onMount(async () => {
    try {
      await initPyodide();
      status = "ready";
      await updatePlot(latex);
    } catch (e) {
      console.error(e);
      status = "error";
    }
  });

  // ---------------------------------------------------------------------------
  // Cálculo do intervalo de frequências
  // ---------------------------------------------------------------------------

  /**
   * Calcula intervalo de frequências: 2 décadas abaixo do menor polo/zero
   * e 2 décadas acima do maior polo/zero (usando módulo para complexos).
   */
  function computeFrequencyRange(tf: TransferFunctionData): [number, number] {
    const all = [...tf.poles, ...tf.zeros];
    const mags = all
      .map((p) => Math.sqrt(p.re ** 2 + p.im ** 2))
      .filter((m) => m > 1e-10); // ignora polo/zero na origem

    if (mags.length === 0) return [0.01, 100];

    const wMin = Math.min(...mags) / 100; // 2 décadas abaixo
    const wMax = Math.max(...mags) * 100; // 2 décadas acima

    // Mantém dentro de limites razoáveis para o plot
    return [Math.max(wMin, 1e-4), Math.min(wMax, 1e6)];
  }

  /** Gera array de N pontos em escala log entre start e end. */
  function logspace(start: number, end: number, n = 500): number[] {
    const logStart = Math.log10(start);
    const logEnd = Math.log10(end);
    return Array.from(
      { length: n },
      (_, i) => 10 ** (logStart + (i / (n - 1)) * (logEnd - logStart))
    );
  }

  // ---------------------------------------------------------------------------
  // Atualização do plot
  // ---------------------------------------------------------------------------

  async function updatePlot(currentLatex: string) {
    if (!currentLatex.trim() || status !== "ready") return;

    parseError = null;
    computing = true;
    try {
      tfData = await parseTransferFunction(currentLatex);
      asymptotes = computeAsymptotes(tfData);
      const [wMin, wMax] = computeFrequencyRange(tfData);
      const w = logspace(wMin, wMax);
      [bodeData, stepData] = await Promise.all([
        computeBode(tfData.num, tfData.den, w),
        computeStepResponse(tfData.num, tfData.den),
      ]);
    } catch (e) {
      parseError = "Expressão inválida ou não suportada.";
      bodeData = null;
      stepData = null;
      tfData = null;
      asymptotes = [];
    } finally {
      computing = false;
    }
  }

  function handleEquationChange(newLatex: string) {
    latex = newLatex;
    updatePlot(newLatex);
  }

  // ---------------------------------------------------------------------------
  // 8.1 — Drag no plano s → atualiza equação + gráficos
  // ---------------------------------------------------------------------------

  async function handlePoleDrag(
    newPoles: typeof tfData extends null ? never : (typeof tfData)["poles"],
    newZeros: typeof tfData extends null ? never : (typeof tfData)["zeros"]
  ) {
    if (!tfData) return;

    const monicNum = polyFromRoots(newZeros);
    const monicDen = polyFromRoots(newPoles);

    const newTfData = {
      num: monicNum.map((c) => c * tfData.num[0]),
      den: monicDen.map((c) => c * tfData.den[0]),
      poles: newPoles,
      zeros: newZeros,
    };

    // Atualiza equação exibida no MathLive (sem disparar re-parse)
    latex = tfDataToLatex(newTfData);

    tfData = newTfData;
    asymptotes = computeAsymptotes(newTfData);

    const [wMin, wMax] = computeFrequencyRange(newTfData);
    const w = logspace(wMin, wMax);
    [bodeData, stepData] = await Promise.all([
      computeBode(newTfData.num, newTfData.den, w),
      computeStepResponse(newTfData.num, newTfData.den),
    ]);
  }

  // ---------------------------------------------------------------------------
  // 8.2 — Hover no plano s → marcador no Bode
  // ---------------------------------------------------------------------------

  function handleHoverFrequency(frequency: number | null) {
    hoveredFrequency = frequency;
  }

  // ---------------------------------------------------------------------------
  // Formatação
  // ---------------------------------------------------------------------------

  function formatComplex(re: number, im: number): string {
    if (Math.abs(im) < 1e-9) return re.toFixed(3);
    const sign = im >= 0 ? "+" : "−";
    return `${re.toFixed(3)} ${sign} ${Math.abs(im).toFixed(3)}j`;
  }
</script>

<div class="app">
  <!-- Cabeçalho -->
  <header>
    <div class="header-left">
      <h1>BodeViz</h1>
      <p class="subtitle">Visualização de Diagramas de Bode</p>
    </div>
    <div class="header-controls">
      <!-- Toggle unidade de frequência -->
      <div class="unit-toggle" role="group" aria-label="Unidade de frequência">
        <button
          class:active={freqUnit === "rad/s"}
          onclick={() => (freqUnit = "rad/s")}
        >rad/s</button>
        <button
          class:active={freqUnit === "Hz"}
          onclick={() => (freqUnit = "Hz")}
        >Hz</button>
      </div>

      <!-- Toggle de tema -->
      <button
        class="theme-btn"
        aria-label="Alternar tema"
        onclick={() => (darkMode = !darkMode)}
        title={darkMode ? "Mudar para modo claro" : "Mudar para modo escuro"}
      >
        {darkMode ? "☀️" : "🌙"}
      </button>
    </div>
  </header>

  <!-- Loading / Erro -->
  {#if status === "loading"}
    <div class="status-banner loading">
      <div class="spinner"></div>
      <span>{loadingMessage}</span>
    </div>
  {:else if status === "error"}
    <div class="status-banner error">
      Falha ao carregar o motor matemático. Verifique sua conexão com a internet.
    </div>
  {/if}

  <!-- Conteúdo principal -->
  {#if status === "ready"}
    <main>
      <!-- Entrada da equação -->
      <section class="input-section">
        <label class="field-label">Função de Transferência H(s)</label>
        <MathInput value={latex} onchange={handleEquationChange} />
        {#if parseError}
          <p class="error-msg">{parseError}</p>
        {/if}
        {#if computing}
          <p class="computing-msg">Calculando...</p>
        {/if}
      </section>

      <!-- Informações do sistema -->
      {#if tfData}
        <section class="system-info">
          <div class="info-group">
            <span class="info-label">Polos</span>
            <div class="info-values">
              {#each tfData.poles as p}
                <span class="badge pole">{formatComplex(p.re, p.im)}</span>
              {/each}
              {#if tfData.poles.length === 0}
                <span class="badge empty">—</span>
              {/if}
            </div>
          </div>
          <div class="info-group">
            <span class="info-label">Zeros</span>
            <div class="info-values">
              {#each tfData.zeros as z}
                <span class="badge zero">{formatComplex(z.re, z.im)}</span>
              {/each}
              {#if tfData.zeros.length === 0}
                <span class="badge empty">—</span>
              {/if}
            </div>
          </div>
        </section>
      {/if}

      <!-- Plano S e Diagrama de Bode lado a lado -->
      <div class="plots-row">
        <section class="plot-section">
          <h2>Plano S — Polos e Zeros</h2>
          <PoleZeroPlot
            data={tfData}
            onDragEnd={handlePoleDrag}
            onHoverFrequency={handleHoverFrequency}
          />
        </section>

        <section class="plot-section">
          <h2>Diagrama de Bode</h2>
          <BodePlot data={bodeData} {freqUnit} highlightFrequency={hoveredFrequency} />
        </section>
      </div>

      <!-- Resposta ao Degrau -->
      <section class="plot-section">
        <h2>Resposta ao Degrau</h2>
        <StepPlot data={stepData} />
      </section>
    </main>
  {/if}
</div>

<style>
  /* ---- Variáveis de tema ---- */
  :global(:root),
  :global([data-theme="light"]) {
    --bg-app: #f1f5f9;
    --bg-card: #ffffff;
    --bg-input: #f8fafc;
    --border: #e2e8f0;
    --text-primary: #0f172a;
    --text-secondary: #64748b;
    --text-muted: #94a3b8;
    --accent: #2563eb;
    --accent-light: #dbeafe;
    --pole-bg: #dbeafe;
    --pole-border: #93c5fd;
    --pole-text: #1d4ed8;
    --zero-bg: #dcfce7;
    --zero-border: #86efac;
    --zero-text: #15803d;
    --error-bg: #fef2f2;
    --error-text: #dc2626;
    --spinner-track: #e2e8f0;
    --spinner-active: #2563eb;
  }

  :global([data-theme="dark"]) {
    --bg-app: #0f172a;
    --bg-card: #1e293b;
    --bg-input: #0f172a;
    --border: #334155;
    --text-primary: #e2e8f0;
    --text-secondary: #94a3b8;
    --text-muted: #64748b;
    --accent: #38bdf8;
    --accent-light: #0c4a6e;
    --pole-bg: #1e3a5f;
    --pole-border: #1d4ed8;
    --pole-text: #93c5fd;
    --zero-bg: #14532d;
    --zero-border: #15803d;
    --zero-text: #86efac;
    --error-bg: #450a0a;
    --error-text: #fca5a5;
    --spinner-track: #334155;
    --spinner-active: #38bdf8;
  }

  :global(body) {
    margin: 0;
    font-family: "Inter", system-ui, sans-serif;
    background: var(--bg-app);
    color: var(--text-primary);
    transition: background 0.2s, color 0.2s;
  }

  :global(.jxgbox) {
    border-radius: 6px;
    border: 1px solid var(--border) !important;
    background: var(--bg-card) !important;
  }

  :global(math-field) {
    width: 100%;
    background: var(--bg-input);
    color: var(--text-primary);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.5rem;
    font-size: 1.25rem;
    display: block;
  }

  /* ---- Layout ---- */
  .app {
    max-width: 960px;
    margin: 0 auto;
    padding: 1.5rem;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--border);
  }

  .header-left h1 {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--accent);
    margin: 0 0 0.2rem;
  }

  .subtitle {
    color: var(--text-muted);
    margin: 0;
    font-size: 0.875rem;
  }

  .header-controls {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  /* ---- Toggle unidade ---- */
  .unit-toggle {
    display: flex;
    border: 1px solid var(--border);
    border-radius: 6px;
    overflow: hidden;
  }

  .unit-toggle button {
    padding: 0.35rem 0.75rem;
    font-size: 0.8rem;
    font-weight: 500;
    border: none;
    background: var(--bg-card);
    color: var(--text-secondary);
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }

  .unit-toggle button.active {
    background: var(--accent);
    color: #fff;
  }

  /* ---- Toggle tema ---- */
  .theme-btn {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.35rem 0.6rem;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    transition: background 0.15s;
  }

  /* ---- Status banners ---- */
  .status-banner {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
    border-radius: 8px;
    margin-bottom: 1rem;
    font-size: 0.875rem;
  }

  .status-banner.loading {
    background: var(--bg-card);
    color: var(--text-secondary);
    border: 1px solid var(--border);
  }

  .status-banner.error {
    background: var(--error-bg);
    color: var(--error-text);
    border: 1px solid var(--error-text);
  }

  .spinner {
    width: 16px;
    height: 16px;
    border: 2px solid var(--spinner-track);
    border-top-color: var(--spinner-active);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  /* ---- Seções ---- */
  main { display: flex; flex-direction: column; gap: 1.25rem; }

  section {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1.25rem;
  }

  h2 {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-muted);
    margin: 0 0 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .field-label {
    display: block;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
    margin-bottom: 0.5rem;
  }

  .error-msg { color: var(--error-text); font-size: 0.8rem; margin: 0.5rem 0 0; }
  .computing-msg { color: var(--text-muted); font-size: 0.8rem; margin: 0.5rem 0 0; }

  /* ---- Layout dos gráficos ---- */
  .plots-row {
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 1.25rem;
    align-items: start;
  }

  @media (max-width: 700px) {
    .plots-row { grid-template-columns: 1fr; }
  }

  /* ---- Info do sistema ---- */
  .system-info { display: flex; gap: 2rem; padding: 0.875rem 1.25rem; }

  .info-group { display: flex; align-items: center; gap: 0.75rem; }

  .info-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .info-values { display: flex; flex-wrap: wrap; gap: 0.4rem; }

  .badge {
    font-family: "Courier New", monospace;
    font-size: 0.8rem;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
  }

  .badge.pole { background: var(--pole-bg); color: var(--pole-text); border: 1px solid var(--pole-border); }
  .badge.zero { background: var(--zero-bg); color: var(--zero-text); border: 1px solid var(--zero-border); }
  .badge.empty { color: var(--text-muted); }
</style>
