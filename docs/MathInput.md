# MathInput (src/lib/components/MathInput.svelte)

## Objetivo

Componente de entrada matematica em LaTeX usando MathLive.

## Contrato

Props:

- value?: string
- onchange?: (latex: string) => void

Comportamento:

- renderiza o web component `<math-field>`;
- em cada input, atualiza value e notifica onchange em tempo real.

## Integracao no app

No fluxo principal, a pagina recebe o LaTeX atualizado e dispara novo processamento simbolico e numerico via pyodideService.

## Testes

- o modulo mathlive e mockado em ambiente de teste;
- o comportamento do input e validado via alteracao de `.value` e disparo de evento input.
