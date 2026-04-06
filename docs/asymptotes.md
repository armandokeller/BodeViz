# Assintotas de Bode (src/lib/math/symbolic/asymptotes.ts)

## Objetivo

Derivar frequencias de quebra e inclinacoes assintoticas de magnitude a partir dos polos e zeros da funcao de transferencia.

## Tipo retornado

```ts
interface Asymptote {
  type: "pole" | "zero";
  frequency: number; // rad/s
  slope: number;     // dB/dec
  draggable: true;
}
```

## Regras implementadas

- polo real: -20 dB/dec em |p|
- zero real: +20 dB/dec em |z|
- par complexo de polos: -40 dB/dec em |p|
- par complexo de zeros: +40 dB/dec em |z|
- elemento na origem (modulo ~0): ignorado para quebra finita

## Pares conjugados

Para evitar contagem duplicada:

- considera apenas raizes com parte imaginaria positiva para representar o par;
- aplica contribuicao dobrada (+/-40 dB/dec) nesses casos.

## API

```ts
computeAsymptotes(tfData: TransferFunctionData): Asymptote[]
```

Retorno ordenado por frequencia crescente.
