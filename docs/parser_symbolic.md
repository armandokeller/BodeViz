# Parser simbolico (LaTeX -> SymPy)

## Visao geral

O parser simbolico e implementado no engine Python e consumido pelo frontend via pyodideService.

```text
MathLive (LaTeX)
    -> parse_transfer_function(latex)
            -> SymPy parse_latex (backend lark)
            -> simplificacao/algebra simbolica
            -> extracao de num, den, zeros, poles
```

## Formatos de entrada esperados

O parser suporta expressoes racionais em s, incluindo:

- forma fatorada com ganho;
- forma polinomial expandida;
- combinacoes mistas;
- polos/zeros complexos;
- ganho negativo.

## Garantias de projeto

- Sem regex para analise matematica.
- Normalizacao simbolica garante coerencia entre representacoes equivalentes.
- Falhas de parsing propagam excecao para tratamento no frontend.

## Papel no fluxo do app

O resultado deste parser alimenta:

- engine numerico (Bode + degrau);
- plano s (polos e zeros arrastaveis);
- calculo de assintotas no frontend.
