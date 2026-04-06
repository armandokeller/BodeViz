/**
 * bodeChart.ts
 *
 * Wrapper JSXGraph para o Diagrama de Bode.
 *
 * Responsabilidade: renderizar dois gráficos (magnitude em dB e fase em graus)
 * com eixo x logarítmico, a partir dos dados numéricos do engine_numeric.py.
 *
 * "Renderização manual": a transformação log10 das frequências é feita
 * explicitamente aqui, incluindo conversão opcional para Hz.
 */

import JXG from "jsxgraph";
import type { BodeData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export type FreqUnit = "rad/s" | "Hz";

export interface BodeChartConfig {
  freqUnit?: FreqUnit;
}

export interface BodeChartInstance {
  magnitude: unknown;
  phase: unknown;
  /** Libera os recursos JSXGraph dos dois boards. */
  destroy(): void;
  /**
   * Exibe uma linha vertical tracejada na frequência fornecida (rad/s) em ambos
   * os panels. Chamar com null remove o marcador existente.
   */
  setFrequencyMarker(frequency: number | null): void;
}

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

const TWO_PI = 2 * Math.PI;

const BOARD_OPTIONS = {
  axis: false,
  showCopyright: false,
  showNavigation: false,
  pan: { enabled: false },
  zoom: { enabled: false },
};

const MAGNITUDE_CURVE_STYLE = { strokeColor: "#2563eb", strokeWidth: 2, highlight: false };
const PHASE_CURVE_STYLE = { strokeColor: "#16a34a", strokeWidth: 2, highlight: false };
const LABEL_STYLE = { fixed: true, highlight: false, fontSize: 12, strokeColor: "#64748b" };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Converte frequências (rad/s) para coordenadas log10, aplicando escala de unidade.
 * Para Hz: divide por 2π antes de tomar log10.
 */
function toLogFreqs(frequencies: number[], freqUnit: FreqUnit): number[] {
  const scale = freqUnit === "Hz" ? 1 / TWO_PI : 1;
  return frequencies.map((f) => Math.log10(f * scale));
}

function boundingBoxFor(
  logFreqs: number[],
  yValues: number[],
  yPadding = 10
): [number, number, number, number] {
  const xMin = Math.min(...logFreqs);
  const xMax = Math.max(...logFreqs);
  const yMin = Math.min(...yValues) - yPadding;
  const yMax = Math.max(...yValues) + yPadding;
  return [xMin, yMax, xMax, yMin]; // JSXGraph: [left, top, right, bottom]
}

// Unicode superscripts for 0–9 and minus sign
const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};

function formatDecadeLabel(exp: number): string {
  return "10" + String(exp).split("").map((c) => SUPERSCRIPTS[c] ?? c).join("");
}

/**
 * Cria os eixos X (escala log) e Y (linear) no board.
 * O eixo X exibe ticks principais a cada década (10ⁿ) e
 * ticks secundários nas posições log10(2..9) dentro de cada década.
 */
function setupAxes(
  board: ReturnType<typeof JXG.JSXGraph.initBoard>,
  bbox: [number, number, number, number]
): void {
  const [xMin, , xMax] = bbox;

  // Y-axis — linear, ticks padrão JSXGraph
  board.create("axis", [[0, 0], [0, 1]], {
    strokeColor: "#555",
    highlight: false,
    lastArrow: false,
    firstArrow: false,
  });

  // X-axis — suprime os ticks automáticos; usaremos ticks manuais
  const xAxis = board.create("axis", [[0, 0], [1, 0]], {
    strokeColor: "#555",
    highlight: false,
    lastArrow: false,
    firstArrow: false,
    ticks: { visible: false },
  });

  const startDecade = Math.floor(xMin);
  const endDecade = Math.ceil(xMax);

  // Ticks principais: uma por década, com label 10ⁿ
  const majorPositions: number[] = [];
  for (let d = startDecade; d <= endDecade; d++) {
    majorPositions.push(d);
  }
  board.create("ticks", [xAxis, majorPositions], {
    insertTicks: false,
    majorHeight: 12,
    minorTicks: 0,
    strokeColor: "#333",
    drawLabels: true,
    labels: majorPositions.map((d) => formatDecadeLabel(d)),
    label: { offset: [0, -14], anchorX: "middle" },
  });

  // Ticks secundários: log10(2..9) dentro de cada década
  const minorOffsets = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => Math.log10(n));
  const minorPositions: number[] = [];
  for (let d = startDecade; d < endDecade; d++) {
    for (const offset of minorOffsets) {
      minorPositions.push(d + offset);
    }
  }
  if (minorPositions.length > 0) {
    board.create("ticks", [xAxis, minorPositions], {
      insertTicks: false,
      majorHeight: 5,
      minorTicks: 0,
      labels: false,
      strokeColor: "#aaa",
      strokeWidth: 1,
    });
  }
}

/** Adiciona labels de eixo dentro do board JSXGraph. */
function addAxisLabels(
  board: ReturnType<typeof JXG.JSXGraph.initBoard>,
  yLabel: string,
  xLabel: string,
  bbox: [number, number, number, number]
): void {
  const [xMin, yMax, xMax, yMin] = bbox;
  const xMid = (xMin + xMax) / 2;
  const yMid = (yMin + yMax) / 2;

  // Label do eixo Y (canto superior esquerdo)
  board.create("text", [xMin, yMax, yLabel], {
    ...LABEL_STYLE,
    anchorX: "left",
    anchorY: "top",
  });

  // Label do eixo X (centro inferior)
  board.create("text", [xMid, yMin, xLabel], {
    ...LABEL_STYLE,
    anchorX: "middle",
    anchorY: "bottom",
  });

  // Silencia variáveis não utilizadas no lint
  void yMid;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Cria os boards de magnitude e fase e plota os dados de Bode.
 *
 * @param magnitudeEl - Elemento DOM para o gráfico de magnitude.
 * @param phaseEl     - Elemento DOM para o gráfico de fase.
 * @param data        - Dados calculados pelo engine_numeric.
 * @param config      - Opções: unidade do eixo de frequência (padrão: 'rad/s').
 */
export function createBodeChart(
  magnitudeEl: HTMLElement,
  phaseEl: HTMLElement,
  data: BodeData,
  config: BodeChartConfig = {}
): BodeChartInstance {
  const freqUnit = config.freqUnit ?? "rad/s";
  const xLabel = freqUnit === "Hz" ? "Frequência [Hz]" : "Frequência [rad/s]";
  const logFreqs = toLogFreqs(data.frequencies, freqUnit);

  const magBbox = boundingBoxFor(logFreqs, data.magnitude_db);
  const magBoard = JXG.JSXGraph.initBoard(magnitudeEl, {
    ...BOARD_OPTIONS,
    boundingbox: magBbox,
  });
  setupAxes(magBoard, magBbox);
  magBoard.create("curve", [logFreqs, data.magnitude_db], MAGNITUDE_CURVE_STYLE);
  addAxisLabels(magBoard, "Magnitude [dB]", xLabel, magBbox);

  const phaseBbox = boundingBoxFor(logFreqs, data.phase_deg, 5);
  const phaseBoard = JXG.JSXGraph.initBoard(phaseEl, {
    ...BOARD_OPTIONS,
    boundingbox: phaseBbox,
  });
  setupAxes(phaseBoard, phaseBbox);
  phaseBoard.create("curve", [logFreqs, data.phase_deg], PHASE_CURVE_STYLE);
  addAxisLabels(phaseBoard, "Fase [°]", xLabel, phaseBbox);

  // Marcadores de frequência (8.2 cross-highlight) — referências mutáveis
  let magMarker: ReturnType<typeof magBoard.create> | null = null;
  let phaseMarker: ReturnType<typeof phaseBoard.create> | null = null;

  const MARKER_STYLE = {
    strokeColor: "#f59e0b",
    dash: 2,
    strokeWidth: 1,
    fixed: true,
    highlight: false,
  };

  return {
    magnitude: magBoard,
    phase: phaseBoard,
    destroy() {
      JXG.JSXGraph.freeBoard(magBoard);
      JXG.JSXGraph.freeBoard(phaseBoard);
    },
    setFrequencyMarker(frequency: number | null) {
      // Remove marcadores anteriores
      if (magMarker) { magBoard.removeObject(magMarker); magMarker = null; }
      if (phaseMarker) { phaseBoard.removeObject(phaseMarker); phaseMarker = null; }

      if (frequency === null) return;

      const x = Math.log10(frequency * (freqUnit === "Hz" ? 1 / TWO_PI : 1));
      magMarker = magBoard.create(
        "segment",
        [[x, magBbox[3]], [x, magBbox[1]]],
        MARKER_STYLE
      );
      phaseMarker = phaseBoard.create(
        "segment",
        [[x, phaseBbox[3]], [x, phaseBbox[1]]],
        MARKER_STYLE
      );
    },
  };
}

/**
 * Atualiza os gráficos existentes com novos dados.
 *
 * @param instance - Instância retornada por createBodeChart.
 * @param data     - Novos dados de Bode.
 * @param config   - Opções de configuração (mesmas do createBodeChart).
 */
export function updateBodeChart(
  instance: BodeChartInstance,
  data: BodeData,
  config: BodeChartConfig = {}
): void {
  const freqUnit = config.freqUnit ?? "rad/s";
  const logFreqs = toLogFreqs(data.frequencies, freqUnit);
  const magBoard = instance.magnitude as ReturnType<typeof JXG.JSXGraph.initBoard>;
  const phaseBoard = instance.phase as ReturnType<typeof JXG.JSXGraph.initBoard>;

  magBoard.create("curve", [logFreqs, data.magnitude_db], MAGNITUDE_CURVE_STYLE);
  phaseBoard.create("curve", [logFreqs, data.phase_deg], PHASE_CURVE_STYLE);
}
