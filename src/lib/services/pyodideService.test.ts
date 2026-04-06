import { describe, it, expect, vi, beforeEach } from "vitest";
import { initPyodide, isReady, parseTransferFunction, computeBode,
         _resetForTesting, _setLoader } from "./pyodideService";

// ---------------------------------------------------------------------------
// Mock do Pyodide
// ---------------------------------------------------------------------------

const FAKE_TF_JSON = JSON.stringify({
  num: [1],
  den: [1, 1],
  zeros: [],
  poles: [{ re: -1, im: 0 }],
});

const FAKE_BODE_JSON = JSON.stringify({
  frequencies: [0.01, 1.0, 100.0],
  magnitude_db: [0.0, -3.01, -40.0],
  phase_deg: [-0.57, -45.0, -89.4],
});

function makeMockPyodide() {
  return {
    loadPackage: vi.fn().mockResolvedValue(undefined),
    runPythonAsync: vi.fn().mockImplementation((code: string) => {
      if (code.includes("parse_transfer_function")) return Promise.resolve(FAKE_TF_JSON);
      if (code.includes("compute_bode")) return Promise.resolve(FAKE_BODE_JSON);
      return Promise.resolve(undefined);
    }),
  };
}

// ---------------------------------------------------------------------------
// Setup: reinicia o singleton e injeta o loader falso antes de cada teste
// ---------------------------------------------------------------------------

let mockPyodide: ReturnType<typeof makeMockPyodide>;
let mockLoader: ReturnType<typeof vi.fn>;

beforeEach(() => {
  mockPyodide = makeMockPyodide();
  mockLoader = vi.fn().mockResolvedValue(mockPyodide);
  _resetForTesting();
  _setLoader(mockLoader);
});

// ---------------------------------------------------------------------------
// Testes
// ---------------------------------------------------------------------------

describe("initPyodide", () => {
  it("chama o loader uma vez", async () => {
    await initPyodide();
    expect(mockLoader).toHaveBeenCalledTimes(1);
  });

  it("instala micropip via loadPackage", async () => {
    await initPyodide();
    expect(mockPyodide.loadPackage).toHaveBeenCalledWith("micropip");
  });

  it("instala sympy, scipy e lark via micropip", async () => {
    await initPyodide();
    const calls = mockPyodide.runPythonAsync.mock.calls.map((c: string[]) => c[0]);
    const micropipCall = calls.find((c: string) => c.includes("micropip.install"));
    expect(micropipCall).toBeDefined();
    expect(micropipCall).toContain("sympy");
    expect(micropipCall).toContain("scipy");
    expect(micropipCall).toContain("lark");
  });

  it("carrega o código dos engines Python", async () => {
    await initPyodide();
    const calls = mockPyodide.runPythonAsync.mock.calls.map((c: string[]) => c[0]);
    const hasSymbolicEngine = calls.some((c: string) => c.includes("parse_transfer_function"));
    const hasNumericEngine = calls.some((c: string) => c.includes("compute_bode"));
    expect(hasSymbolicEngine).toBe(true);
    expect(hasNumericEngine).toBe(true);
  });

  it("singleton: loader chamado apenas uma vez em múltiplos inits", async () => {
    await initPyodide();
    await initPyodide();
    await initPyodide();
    expect(mockLoader).toHaveBeenCalledTimes(1);
  });
});

describe("isReady", () => {
  it("retorna false antes do init", () => {
    expect(isReady()).toBe(false);
  });

  it("retorna true após o init", async () => {
    await initPyodide();
    expect(isReady()).toBe(true);
  });
});

describe("parseTransferFunction", () => {
  beforeEach(() => initPyodide());

  it("retorna num e den corretos", async () => {
    const result = await parseTransferFunction(String.raw`\frac{1}{s+1}`);
    expect(result.num).toEqual([1]);
    expect(result.den).toEqual([1, 1]);
  });

  it("retorna zeros como array", async () => {
    const result = await parseTransferFunction(String.raw`\frac{1}{s+1}`);
    expect(Array.isArray(result.zeros)).toBe(true);
  });

  it("retorna poles com re e im", async () => {
    const result = await parseTransferFunction(String.raw`\frac{1}{s+1}`);
    expect(result.poles[0]).toMatchObject({ re: -1, im: 0 });
  });

  it("passa o latex para o código Python", async () => {
    await parseTransferFunction(String.raw`\frac{1}{s+1}`);
    const calls = mockPyodide.runPythonAsync.mock.calls.map((c: string[]) => c[0]);
    const engineCall = calls.find((c: string) => c.includes("parse_transfer_function"));
    expect(engineCall).toContain(String.raw`\frac{1}{s+1}`);
  });
});

describe("computeBode", () => {
  beforeEach(() => initPyodide());

  it("retorna frequencies, magnitude_db e phase_deg", async () => {
    const result = await computeBode([1], [1, 1]);
    expect(result.frequencies).toEqual([0.01, 1.0, 100.0]);
    expect(result.magnitude_db).toEqual([0.0, -3.01, -40.0]);
    expect(result.phase_deg).toEqual([-0.57, -45.0, -89.4]);
  });

  it("passa num e den para o código Python", async () => {
    await computeBode([1], [1, 1]);
    const calls = mockPyodide.runPythonAsync.mock.calls.map((c: string[]) => c[0]);
    const engineCall = calls.find((c: string) => c.includes("compute_bode(num="));
    expect(engineCall).toContain("num=[1]");
    expect(engineCall).toContain("den=[1,1]");
  });

  it("aceita frequências opcionais", async () => {
    await computeBode([1], [1, 1], [1.0]);
    const calls = mockPyodide.runPythonAsync.mock.calls.map((c: string[]) => c[0]);
    const engineCall = calls.find((c: string) => c.includes("compute_bode(num="));
    expect(engineCall).toContain("w=[1]");
  });
});
