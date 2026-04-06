# Engine Simbolico (python/engine_symbolic.py)

## Objetivo

Converter uma expressao LaTeX de H(s) em representacao simbolica canônica e extrair:

- coeficientes de numerador e denominador;
- zeros;
- polos.

Este modulo e a fonte unica da verdade do modelo matematico.

## API publica

### parse_transfer_function(latex: str) -> dict

Entrada:

- latex: string LaTeX representando uma funcao racional em s.

Saida:

| Campo | Tipo | Descricao |
|---|---|---|
| num | list[float] | Coeficientes do numerador em ordem decrescente de s |
| den | list[float] | Coeficientes do denominador em ordem decrescente de s |
| zeros | list[complex] | Zeros da funcao |
| poles | list[complex] | Polos da funcao |

## Pipeline interno

```text
LaTeX
    -> parse_latex(..., backend="lark")
    -> simplify(cancel(expr))
    -> fraction(expr)                   # separa num/den
    -> Poly(..., s).all_coeffs()
    -> Poly(..., s).all_roots()
```

## Dependencias

- sympy (algebra simbolica e parser LaTeX)
- lark (backend de parsing LaTeX usado no SymPy)

## Garantias importantes

- Sem regex para interpretar matematica.
- Formas fatoradas e expandidas convergem para a mesma representacao interna.
- Zeros e polos complexos sao preservados para uso nos modulos de visualizacao.
