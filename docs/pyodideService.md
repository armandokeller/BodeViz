# Servico Pyodide (src/lib/services/pyodideService.ts)

## Objetivo

Centralizar toda comunicacao entre frontend e Python executado via Pyodide no WebView.

## Fluxo

```text
Svelte UI
  -> pyodideService.ts
      -> Pyodide (WASM)
          -> python/engine_symbolic.py
          -> python/engine_numeric.py
```

Toda execucao Python ocorre no cliente (WebView), nao no processo Rust do Tauri.

## Inicializacao

### initPyodide(): Promise<void>

- Carrega Pyodide do CDN `https://cdn.jsdelivr.net/pyodide/v0.27.0/full/`.
- Carrega `micropip`.
- Instala `sympy`, `scipy` e `lark`.
- Injeta os codigos Python dos engines no runtime.
- Funciona como singleton (chamadas repetidas nao reinicializam).

### isReady(): boolean

Retorna se o runtime ja foi inicializado.

## API de dominio

### parseTransferFunction(latex: string): Promise<TransferFunctionData>

Retorna:

- num: number[]
- den: number[]
- zeros: { re: number, im: number }[]
- poles: { re: number, im: number }[]

### computeBode(num: number[], den: number[], w?: number[]): Promise<BodeData>

Retorna:

- frequencies: number[]
- magnitude_db: number[]
- phase_deg: number[]

### computeStepResponse(num: number[], den: number[], tEnd?: number): Promise<StepData>

Retorna:

- time: number[]
- response: number[]

## Tipos exportados

- Complex
- TransferFunctionData
- BodeData
- StepData

## Suporte a testes

- _setLoader(fn): injeta loader customizado de Pyodide para testes.
- _resetForTesting(): reseta singleton interno.
