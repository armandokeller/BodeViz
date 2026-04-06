/**
 * pyodideService.ts
 *
 * Ponto de entrada único para toda comunicação com o Python/Pyodide.
 * Responsabilidades:
 *   1. Carregar o runtime Pyodide (singleton).
 *   2. Instalar sympy, scipy e lark via micropip.
 *   3. Disponibilizar os engines simbólico e numérico para o frontend.
 *
 * A comunicação ocorre inteiramente no WebView (JS → Pyodide),
 * nunca via invoke do Tauri.
 */

import engineSymbolicCode from "../../../python/engine_symbolic.py?raw";
import engineNumericCode from "../../../python/engine_numeric.py?raw";

// ---------------------------------------------------------------------------
// Tipos públicos
// ---------------------------------------------------------------------------

export type Complex = { re: number; im: number };

export interface TransferFunctionData {
  num: number[];
  den: number[];
  zeros: Complex[];
  poles: Complex[];
}

export interface BodeData {
  frequencies: number[];
  magnitude_db: number[];
  phase_deg: number[];
}

export interface StepData {
  time: number[];
  response: number[];
}

// ---------------------------------------------------------------------------
// Loader (substituível em testes)
// ---------------------------------------------------------------------------

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.0/full/";

let _loader: () => Promise<PyodideInterface> = async () => {
  // Importação dinâmica do CDN — não depende de script tag no HTML.
  // Vite-ignore evita que o bundler tente resolver esta URL externa.
  const { loadPyodide } = await import(
    /* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`
  );
  return loadPyodide({ indexURL: PYODIDE_INDEX_URL });
};

/** Substitui o loader. Usado exclusivamente em testes. */
export function _setLoader(fn: () => Promise<PyodideInterface>): void {
  _loader = fn;
}

// ---------------------------------------------------------------------------
// Singleton interno
// ---------------------------------------------------------------------------

let _instance: PyodideInterface | null = null;

/** Reinicia o estado interno. Usado exclusivamente em testes. */
export function _resetForTesting(): void {
  _instance = null;
}

export function isReady(): boolean {
  return _instance !== null;
}

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------

/**
 * Carrega o Pyodide, instala as dependências Python e define os engines.
 * Chamadas subsequentes são no-op (singleton).
 */
export async function initPyodide(): Promise<void> {
  if (_instance) return;

  _instance = await _loader();

  await _instance.loadPackage("micropip");

  await _instance.runPythonAsync(`
import micropip
await micropip.install(["sympy", "scipy", "lark"])
`);

  // Define as funções dos engines no escopo global do Pyodide
  await _instance.runPythonAsync(engineSymbolicCode);
  await _instance.runPythonAsync(engineNumericCode);
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Converte uma expressão LaTeX em modelo simbólico da função de transferência.
 *
 * @param latex - Expressão LaTeX, ex: `\\frac{1}{s+1}`
 * @returns Coeficientes, zeros e polos da função de transferência.
 */
export async function parseTransferFunction(latex: string): Promise<TransferFunctionData> {
  assertReady();

  const json = await _instance!.runPythonAsync(`
import json as _json
_result = parse_transfer_function(r"""${latex}""")
_result["poles"] = [{"re": float(p.real), "im": float(p.imag)} for p in _result["poles"]]
_result["zeros"] = [{"re": float(z.real), "im": float(z.imag)} for z in _result["zeros"]]
_json.dumps(_result)
`);

  return JSON.parse(json as string) as TransferFunctionData;
}

/**
 * Calcula o Diagrama de Bode para uma função de transferência.
 *
 * @param num - Coeficientes do numerador (ordem decrescente).
 * @param den - Coeficientes do denominador (ordem decrescente).
 * @param w   - Frequências opcionais em rad/s. Se omitido, usa intervalo automático.
 * @returns Frequências, magnitude (dB) e fase (graus).
 */
export async function computeBode(
  num: number[],
  den: number[],
  w?: number[]
): Promise<BodeData> {
  assertReady();

  const wArg = w ? `, w=${JSON.stringify(w)}` : "";

  const json = await _instance!.runPythonAsync(`
import json as _json
_json.dumps(compute_bode(num=${JSON.stringify(num)}, den=${JSON.stringify(den)}${wArg}))
`);

  return JSON.parse(json as string) as BodeData;
}

/**
 * Calcula a resposta ao degrau unitário de uma função de transferência.
 *
 * @param num   - Coeficientes do numerador (ordem decrescente).
 * @param den   - Coeficientes do denominador (ordem decrescente).
 * @param tEnd  - Instante final em segundos. Se omitido, estimado automaticamente.
 * @returns Instantes de tempo e amplitude da resposta.
 */
export async function computeStepResponse(
  num: number[],
  den: number[],
  tEnd?: number
): Promise<StepData> {
  assertReady();

  const tArg = tEnd != null ? `, t_end=${tEnd}` : "";

  const json = await _instance!.runPythonAsync(`
import json as _json
_json.dumps(compute_step_response(num=${JSON.stringify(num)}, den=${JSON.stringify(den)}${tArg}))
`);

  return JSON.parse(json as string) as StepData;
}

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

function assertReady(): void {
  if (!_instance) {
    throw new Error("Pyodide não inicializado. Chame initPyodide() primeiro.");
  }
}
