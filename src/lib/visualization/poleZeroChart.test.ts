import { describe, it, expect, vi, beforeEach } from "vitest";
import type { TransferFunctionData } from "$lib/services/pyodideService";

// ---------------------------------------------------------------------------
// Mock JSXGraph — pontos têm on/X/Y/setPosition
// ---------------------------------------------------------------------------

const { mockBoard } = vi.hoisted(() => {
  const makePt = () => ({
    on: vi.fn(),
    X: vi.fn().mockReturnValue(0),
    Y: vi.fn().mockReturnValue(0),
    setPosition: vi.fn(),
  });

  const mockBoard = {
    create: vi.fn().mockImplementation((type: string) =>
      type === "point" ? makePt() : {}
    ),
    on: vi.fn(),
    update: vi.fn(),
  };
  return { mockBoard };
});

vi.mock("jsxgraph", () => ({
  default: {
    JSXGraph: {
      initBoard: vi.fn().mockReturnValue(mockBoard),
      freeBoard: vi.fn(),
    },
    COORDS_BY_USER: 0,
  },
}));

import JXG from "jsxgraph";
import { createPoleZeroChart } from "./poleZeroChart";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const REAL = (re: number) => ({ re, im: 0 });
const COMPLEX = (re: number, im: number) => ({ re, im });

function makeTF(
  poles: TransferFunctionData["poles"],
  zeros: TransferFunctionData["zeros"]
): TransferFunctionData {
  return { num: [1], den: [1], poles, zeros };
}

const makeEl = () => document.createElement("div");

/** Retorna todos os pontos criados na última chamada. */
function createdPoints() {
  return mockBoard.create.mock.results
    .filter((r, i) => mockBoard.create.mock.calls[i][0] === "point")
    .map((r) => r.value);
}

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------

describe("inicialização", () => {
  beforeEach(() => vi.clearAllMocks());

  it("inicializa um board JSXGraph", () => {
    createPoleZeroChart(makeEl(), makeTF([], []));
    expect(JXG.JSXGraph.initBoard).toHaveBeenCalledTimes(1);
  });

  it("retorna instância com destroy()", () => {
    const inst = createPoleZeroChart(makeEl(), makeTF([], []));
    expect(typeof inst.destroy).toBe("function");
  });

  it("destroy() libera o board", () => {
    const inst = createPoleZeroChart(makeEl(), makeTF([], []));
    inst.destroy();
    expect(JXG.JSXGraph.freeBoard).toHaveBeenCalledTimes(1);
  });

  it("não lança com dados vazios", () => {
    expect(() => createPoleZeroChart(makeEl(), makeTF([], []))).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Polos — aparência e posição
// ---------------------------------------------------------------------------

describe("polos — aparência", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria um ponto por polo real", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-1)], []));
    expect(createdPoints()).toHaveLength(1);
  });

  it("cria dois pontos para par conjugado (draggable + phantom)", () => {
    createPoleZeroChart(makeEl(), makeTF([COMPLEX(-1, 2), COMPLEX(-1, -2)], []));
    expect(createdPoints()).toHaveLength(2);
  });

  it("posiciona polo real em (re, 0)", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-3)], []));
    const [, coords] = mockBoard.create.mock.calls.find((c) => c[0] === "point")!;
    expect(coords[0]).toBeCloseTo(-3);
    expect(coords[1]).toBeCloseTo(0);
  });

  it("face 'x' em polo", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-1)], []));
    const [, , opts] = mockBoard.create.mock.calls.find((c) => c[0] === "point")!;
    expect(opts.face).toBe("x");
  });

  it("cor vermelha em polo", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-1)], []));
    const [, , opts] = mockBoard.create.mock.calls.find((c) => c[0] === "point")!;
    expect(opts.strokeColor).toBe("#ef4444");
  });
});

// ---------------------------------------------------------------------------
// Zeros — aparência e posição
// ---------------------------------------------------------------------------

describe("zeros — aparência", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria um ponto por zero real", () => {
    createPoleZeroChart(makeEl(), makeTF([], [REAL(-5)]));
    expect(createdPoints()).toHaveLength(1);
  });

  it("face 'o' em zero", () => {
    createPoleZeroChart(makeEl(), makeTF([], [REAL(-5)]));
    const [, , opts] = mockBoard.create.mock.calls.find((c) => c[0] === "point")!;
    expect(opts.face).toBe("o");
  });

  it("cor azul em zero", () => {
    createPoleZeroChart(makeEl(), makeTF([], [REAL(-5)]));
    const [, , opts] = mockBoard.create.mock.calls.find((c) => c[0] === "point")!;
    expect(opts.strokeColor).toBe("#2563eb");
  });
});

// ---------------------------------------------------------------------------
// Combinado
// ---------------------------------------------------------------------------

describe("polo + zero", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria marcadores para todos os polos e zeros", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-1), REAL(-5)], [REAL(-2)]));
    expect(createdPoints()).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------
// 8.1 — Drag: polo real
// ---------------------------------------------------------------------------

describe("drag — polo real", () => {
  beforeEach(() => vi.clearAllMocks());

  it("polo real registra handler 'drag' para restringir ao eixo real", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-1)], []));
    const [pt] = createdPoints();
    const dragHandlers = pt.on.mock.calls.filter((c: string[]) => c[0] === "drag");
    expect(dragHandlers).toHaveLength(1);
  });

  it("polo real registra handler 'mouseup'", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-1)], []));
    const [pt] = createdPoints();
    const upHandlers = pt.on.mock.calls.filter((c: string[]) => c[0] === "mouseup");
    expect(upHandlers).toHaveLength(1);
  });

  it("onDragEnd chamado no mouseup do board com polo na nova posição", () => {
    const onDragEnd = vi.fn();
    createPoleZeroChart(makeEl(), makeTF([REAL(-1)], []), { onDragEnd });

    const [pt] = createdPoints();
    pt.X.mockReturnValue(-5);

    // Dispara mouseup no ponto
    const [, upHandler] = pt.on.mock.calls.find((c: string[]) => c[0] === "mouseup")!;
    upHandler();

    // Dispara mouseup no board
    const [, boardUpHandler] = mockBoard.on.mock.calls.find((c: string[]) => c[0] === "mouseup")!;
    boardUpHandler();

    expect(onDragEnd).toHaveBeenCalledWith([{ re: -5, im: 0 }], []);
  });
});

// ---------------------------------------------------------------------------
// 8.1 — Drag: par conjugado
// ---------------------------------------------------------------------------

describe("drag — par conjugado", () => {
  beforeEach(() => vi.clearAllMocks());

  it("onDragEnd inclui conjugado espelhado após mouseup", () => {
    const onDragEnd = vi.fn();
    createPoleZeroChart(
      makeEl(),
      makeTF([COMPLEX(-1, 2), COMPLEX(-1, -2)], []),
      { onDragEnd }
    );

    const pts = createdPoints();
    // O primeiro ponto criado é o draggable (im > 0)
    const draggable = pts[0];
    draggable.X.mockReturnValue(-2);
    draggable.Y.mockReturnValue(3);

    const [, upHandler] = draggable.on.mock.calls.find((c: string[]) => c[0] === "mouseup")!;
    upHandler();

    const [, boardUpHandler] = mockBoard.on.mock.calls.find((c: string[]) => c[0] === "mouseup")!;
    boardUpHandler();

    const [newPoles] = onDragEnd.mock.calls[0];
    expect(newPoles[0]).toEqual({ re: -2, im: 3 });
    expect(newPoles[1]).toEqual({ re: -2, im: -3 });
  });
});

// ---------------------------------------------------------------------------
// 8.2 — Hover
// ---------------------------------------------------------------------------

describe("hover — frequência de quebra", () => {
  beforeEach(() => vi.clearAllMocks());

  it("polo real registra handler 'over'", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-3)], []));
    const [pt] = createdPoints();
    const overHandlers = pt.on.mock.calls.filter((c: string[]) => c[0] === "over");
    expect(overHandlers).toHaveLength(1);
  });

  it("polo real registra handler 'out'", () => {
    createPoleZeroChart(makeEl(), makeTF([REAL(-3)], []));
    const [pt] = createdPoints();
    const outHandlers = pt.on.mock.calls.filter((c: string[]) => c[0] === "out");
    expect(outHandlers).toHaveLength(1);
  });

  it("onHoverFrequency chamado com |re| ao entrar em polo real", () => {
    const onHoverFrequency = vi.fn();
    createPoleZeroChart(makeEl(), makeTF([REAL(-3)], []), { onHoverFrequency });

    const [pt] = createdPoints();
    pt.X.mockReturnValue(-3);

    const [, overHandler] = pt.on.mock.calls.find((c: string[]) => c[0] === "over")!;
    overHandler();

    expect(onHoverFrequency).toHaveBeenCalledWith(3);
  });

  it("onHoverFrequency chamado com null ao sair", () => {
    const onHoverFrequency = vi.fn();
    createPoleZeroChart(makeEl(), makeTF([REAL(-3)], []), { onHoverFrequency });

    const [pt] = createdPoints();
    const [, outHandler] = pt.on.mock.calls.find((c: string[]) => c[0] === "out")!;
    outHandler();

    expect(onHoverFrequency).toHaveBeenCalledWith(null);
  });
});
