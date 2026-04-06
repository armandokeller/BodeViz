"""
Engine simbólico do BodeViz.

Responsabilidade única: converter LaTeX → modelo simbólico (SymPy)
e extrair os coeficientes polinomiais, zeros e polos da função de transferência.

Este módulo é a fonte única da verdade do sistema — todos os dados numéricos
e visuais devem ser derivados daqui.
"""

from sympy import symbols, Poly, simplify, cancel, fraction
from sympy.parsing.latex import parse_latex as _parse_latex_base


def _parse_latex(latex: str):
    """Wrapper interno usando o backend lark (sem dependência de antlr4)."""
    return _parse_latex_base(latex, backend="lark")


s = symbols("s")


def parse_transfer_function(latex: str) -> dict:
    """
    Converte uma string LaTeX em um modelo simbólico da função de transferência.

    Extrai coeficientes do numerador e denominador (ordem decrescente de s),
    além dos zeros e polos como números complexos.

    Args:
        latex: Expressão LaTeX representando H(s), ex: r"\\frac{1}{s+1}"

    Returns:
        Dicionário com as chaves:
          - "num": list[float]  — coeficientes do numerador
          - "den": list[float]  — coeficientes do denominador
          - "zeros": list[complex] — zeros da função
          - "poles": list[complex] — polos da função
    """
    expr = _parse_latex(latex)
    expr = simplify(cancel(expr))

    num_expr, den_expr = fraction(expr)

    num_poly = Poly(num_expr, s)
    den_poly = Poly(den_expr, s)

    num_coeffs = [float(c) for c in num_poly.all_coeffs()]
    den_coeffs = [float(c) for c in den_poly.all_coeffs()]

    zeros = [complex(z) for z in num_poly.all_roots()]
    poles = [complex(p) for p in den_poly.all_roots()]

    return {
        "num": num_coeffs,
        "den": den_coeffs,
        "zeros": zeros,
        "poles": poles,
    }
