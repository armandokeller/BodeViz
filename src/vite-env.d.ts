/// <reference types="vite/client" />

/** Tipo mínimo da instância Pyodide usada internamente pelo serviço. */
interface PyodideInterface {
  loadPackage(packages: string | string[]): Promise<void>;
  runPythonAsync(code: string): Promise<unknown>;
}

/** Função global injetada pelo script do Pyodide no WebView. */
declare function loadPyodide(options: { indexURL: string }): Promise<PyodideInterface>;
