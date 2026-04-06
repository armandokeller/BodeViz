/**
 * poleZeroChart.ts
 *
 * Wrapper JSXGraph para o Diagrama de Polos e Zeros (Plano S).
 *
 * Funcionalidades:
 *   - Polos marcados com X (vermelho), zeros com O (azul)
 *   - Pares conjugados: o polo/zero com im > 0 é arrastável;
 *     o conjugado (im < 0) espelha automaticamente durante o arraste
 *   - Polos/zeros reais: arrastáveis, restritos ao eixo real (im = 0)
 *   - Callbacks: onDragEnd (arrays completos) e onHoverFrequency (freq | null)
 */

import JXG from "jsxgraph";
import type { TransferFunctionData, Complex } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export interface PoleZeroChartOptions {
  /**
   * Chamado quando um polo ou zero é solto após arraste.
   * Fornece os arrays completos atualizados de polos e zeros.
   */
  onDragEnd?: (newPoles: Complex[], newZeros: Complex[]) => void;
  /**
   * Chamado ao entrar/sair de um ponto. Recebe a frequência de quebra
   * (módulo do polo/zero em rad/s) ou null ao sair.
   */
  onHoverFrequency?: (frequency: number | null) => void;
}

export interface PoleZeroChartInstance {
  destroy(): void;
}

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

const EPSILON = 1e-9;

const BOARD_OPTIONS = {
  showCopyright: false,
  showNavigation: false,
  pan: { enabled: false },
  zoom: { enabled: false },
  axis: true,
  keepaspectratio: true,
};

const DRAGGABLE_POLE_STYLE = {
  name: "",
  face: "x" as const,
  size: 5,
  strokeColor: "#ef4444",
  fillColor: "#ef4444",
  strokeWidth: 2,
  highlight: true,
  showInfobox: false,
  fixed: false,
  cursor: "move",
};

const FIXED_POLE_STYLE = {
  name: "",
  face: "x" as const,
  size: 5,
  strokeColor: "#ef4444",
  fillColor: "#ef4444",
  strokeWidth: 2,
  highlight: false,
  showInfobox: false,
  fixed: true,
};

const DRAGGABLE_ZERO_STYLE = {
  name: "",
  face: "o" as const,
  size: 5,
  strokeColor: "#2563eb",
  fillColor: "transparent",
  strokeWidth: 2,
  highlight: true,
  showInfobox: false,
  fixed: false,
  cursor: "move",
};

const FIXED_ZERO_STYLE = {
  name: "",
  face: "o" as const,
  size: 5,
  strokeColor: "#2563eb",
  fillColor: "transparent",
  strokeWidth: 2,
  highlight: false,
  showInfobox: false,
  fixed: true,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function computeBoundingBox(
  data: TransferFunctionData
): [number, number, number, number] {
  const all: Complex[] = [...data.poles, ...data.zeros];

  if (all.length === 0) return [-4, 4, 4, -4];

  const reValues = all.map((p) => p.re);
  const imValues = all.map((p) => p.im);

  const reMin = Math.min(0, ...reValues);
  const reMax = Math.max(0, ...reValues);
  const imMin = Math.min(0, ...imValues);
  const imMax = Math.max(0, ...imValues);

  const reSpan = Math.max(reMax - reMin, 2);
  const imSpan = Math.max(imMax - imMin, 2);
  const span = Math.max(reSpan, imSpan);
  const pad = span * 0.4;

  const reCtr = (reMin + reMax) / 2;
  const imCtr = (imMin + imMax) / 2;
  const half = span / 2 + pad;

  return [reCtr - half, imCtr + half, reCtr + half, imCtr - half];
}

/** Módulo de um número complexo (frequência de quebra). */
function modulus(p: Complex): number {
  return Math.sqrt(p.re ** 2 + p.im ** 2);
}

// ---------------------------------------------------------------------------
// Agrupamento de conjugados
// ---------------------------------------------------------------------------

interface PointGroup {
  /** Índice no array original (poles ou zeros). */
  mainIdx: number;
  /** Índice do conjugado, ou null para ponto real/solitário. */
  conjIdx: number | null;
  isReal: boolean;
}

function groupPoints(points: Complex[]): PointGroup[] {
  const processed = new Set<number>();
  const groups: PointGroup[] = [];

  for (let i = 0; i < points.length; i++) {
    if (processed.has(i)) continue;
    processed.add(i);

    if (Math.abs(points[i].im) < EPSILON) {
      groups.push({ mainIdx: i, conjIdx: null, isReal: true });
    } else if (points[i].im > 0) {
      const conjIdx = points.findIndex(
        (p, j) =>
          !processed.has(j) &&
          Math.abs(p.re - points[i].re) < EPSILON &&
          Math.abs(p.im + points[i].im) < EPSILON
      );
      if (conjIdx >= 0) processed.add(conjIdx);
      groups.push({ mainIdx: i, conjIdx: conjIdx >= 0 ? conjIdx : null, isReal: false });
    } else {
      // im < 0 e sem par encontrado → trata como solitário
      groups.push({ mainIdx: i, conjIdx: null, isReal: false });
    }
  }

  return groups;
}

// ---------------------------------------------------------------------------
// Plotagem de um conjunto de pontos (polos ou zeros)
// ---------------------------------------------------------------------------

/**
 * Plota polos ou zeros no board, com arraste e hover.
 *
 * @returns Função que lê as posições atuais de todos os pontos (para onDragEnd).
 */
function plotPoints(
  board: ReturnType<typeof JXG.JSXGraph.initBoard>,
  points: Complex[],
  draggableStyle: typeof DRAGGABLE_POLE_STYLE,
  fixedStyle: typeof FIXED_POLE_STYLE,
  currentPositions: Complex[], // mutável — atualizado on mouseup
  options: PoleZeroChartOptions
): void {
  const groups = groupPoints(points);

  for (const group of groups) {
    const main = points[group.mainIdx];
    const breakFreq = modulus(main);

    if (group.isReal) {
      // Ponto real: arrastável, restrito ao eixo real
      const pt = board.create("point", [main.re, 0], draggableStyle);

      pt.on("drag", () => {
        pt.setPosition(JXG.COORDS_BY_USER, [pt.X(), 0]);
        board.update();
      });

      pt.on("mouseup", () => {
        currentPositions[group.mainIdx] = { re: pt.X(), im: 0 };
      });

      pt.on("over", () => options.onHoverFrequency?.(Math.abs(pt.X())));
      pt.on("out", () => options.onHoverFrequency?.(null));
    } else if (main.im > 0) {
      // Polo/zero complexo (parte superior): arrastável livremente
      const pt = board.create("point", [main.re, main.im], draggableStyle);

      // Conjugado como ponto dependente (segue automaticamente)
      const ptConj = board.create(
        "point",
        [() => pt.X(), () => -pt.Y()],
        fixedStyle
      );
      void ptConj; // usado via JSXGraph

      pt.on("mouseup", () => {
        currentPositions[group.mainIdx] = { re: pt.X(), im: pt.Y() };
        if (group.conjIdx !== null) {
          currentPositions[group.conjIdx] = { re: pt.X(), im: -pt.Y() };
        }
      });

      pt.on("over", () => options.onHoverFrequency?.(modulus({ re: pt.X(), im: pt.Y() })));
      pt.on("out", () => options.onHoverFrequency?.(null));
    } else {
      // im < 0 sem par: plota como fixo (não deve ocorrer em dados do SymPy)
      board.create("point", [main.re, main.im], fixedStyle);
    }
  }
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Cria o diagrama de polos e zeros no elemento DOM fornecido.
 *
 * @param el      - Elemento DOM onde o board será criado.
 * @param data    - Dados da função de transferência (polos, zeros).
 * @param options - Callbacks opcionais de drag e hover.
 */
export function createPoleZeroChart(
  el: HTMLElement,
  data: TransferFunctionData,
  options: PoleZeroChartOptions = {}
): PoleZeroChartInstance {
  const bbox = computeBoundingBox(data);
  const board = JXG.JSXGraph.initBoard(el, {
    ...BOARD_OPTIONS,
    boundingbox: bbox,
  });

  // Cópias mutáveis das posições para o callback de drag
  const currentPoles: Complex[] = data.poles.map((p) => ({ ...p }));
  const currentZeros: Complex[] = data.zeros.map((p) => ({ ...p }));

  // Wrappers que disparam onDragEnd ao soltar qualquer ponto
  const poleOptions: PoleZeroChartOptions = {
    ...options,
    onHoverFrequency: options.onHoverFrequency,
  };
  const zeroOptions: PoleZeroChartOptions = {
    ...options,
    onHoverFrequency: options.onHoverFrequency,
  };

  plotPoints(board, data.poles, DRAGGABLE_POLE_STYLE, FIXED_POLE_STYLE, currentPoles, poleOptions);
  plotPoints(board, data.zeros, DRAGGABLE_ZERO_STYLE, FIXED_ZERO_STYLE, currentZeros, zeroOptions);

  // Escuta mouseup no board inteiro para disparar onDragEnd após qualquer arraste
  board.on("mouseup", () => {
    if (options.onDragEnd) {
      options.onDragEnd([...currentPoles], [...currentZeros]);
    }
  });

  return {
    destroy() {
      JXG.JSXGraph.freeBoard(board);
    },
  };
}
