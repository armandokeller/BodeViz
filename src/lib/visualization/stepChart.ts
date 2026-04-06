/**
 * stepChart.ts
 *
 * Wrapper JSXGraph para o gráfico de Resposta ao Degrau.
 *
 * Responsabilidade: plotar y(t) vs t a partir dos dados calculados pelo
 * engine_numeric (compute_step_response). Eixos lineares em ambas as dimensões.
 */

import JXG from "jsxgraph";
import type { StepData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export interface StepChartInstance {
  /** Libera os recursos JSXGraph do board. */
  destroy(): void;
}

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

const BOARD_OPTIONS = {
  axis: true,
  showCopyright: false,
  showNavigation: false,
  pan: { enabled: false },
  zoom: { enabled: false },
};

const CURVE_STYLE = { strokeColor: "#7c3aed", strokeWidth: 2, highlight: false };
const LABEL_STYLE = { fixed: true, highlight: false, fontSize: 12, strokeColor: "#64748b" };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function boundingBoxFor(data: StepData): [number, number, number, number] {
  const tMax = Math.max(...data.time);
  const yMin = Math.min(...data.response);
  const yMax = Math.max(...data.response);

  const yPad = Math.max((yMax - yMin) * 0.15, 0.1);
  const tPad = tMax * 0.05;

  return [
    -tPad,
    yMax + yPad,
    tMax + tPad,
    Math.min(yMin - yPad, -0.05),
  ];
}

function addAxisLabels(
  board: ReturnType<typeof JXG.JSXGraph.initBoard>,
  bbox: [number, number, number, number]
): void {
  const [xMin, yMax, xMax, yMin] = bbox;
  const xMid = (xMin + xMax) / 2;

  board.create("text", [xMin, yMax, "Amplitude"], {
    ...LABEL_STYLE,
    anchorX: "left",
    anchorY: "top",
  });

  board.create("text", [xMid, yMin, "t [s]"], {
    ...LABEL_STYLE,
    anchorX: "middle",
    anchorY: "bottom",
  });
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Cria o gráfico de resposta ao degrau no elemento DOM fornecido.
 *
 * @param el   - Elemento DOM onde o board será criado.
 * @param data - Dados calculados pelo engine_numeric (time, response).
 */
export function createStepChart(
  el: HTMLElement,
  data: StepData
): StepChartInstance {
  const bbox = boundingBoxFor(data);

  const board = JXG.JSXGraph.initBoard(el, {
    ...BOARD_OPTIONS,
    boundingbox: bbox,
  });

  board.create("curve", [data.time, data.response], CURVE_STYLE);
  addAxisLabels(board, bbox);

  return {
    destroy() {
      JXG.JSXGraph.freeBoard(board);
    },
  };
}
