"""
Tarefa 3.2 — Parser Simbólico (SEM REGEX).

Valida que o engine_symbolic aceita as formas LaTeX definidas no SDD
e produz o modelo polinomial correto em todos os casos.

Pipeline: LaTeX → SymPy (lark, AST) → expressão racional → {num, den, zeros, poles}
"""
import pytest
from python.engine_symbolic import parse_transfer_function


# ---------------------------------------------------------------------------
# Caso 1 — Fatorado: 10 * (s+1)(s+2) / (s+3)(s+4)
# ---------------------------------------------------------------------------

class TestFatorado:
    """10\\frac{(s+1)(s+2)}{(s+3)(s+4)} — ganho externo × forma fatorada."""

    def setup_method(self):
        self.result = parse_transfer_function(r"10\frac{(s+1)(s+2)}{(s+3)(s+4)}")

    def test_numerador(self):
        assert self.result["num"] == pytest.approx([10, 30, 20])

    def test_denominador(self):
        assert self.result["den"] == pytest.approx([1, 7, 12])

    def test_numero_de_zeros(self):
        assert len(self.result["zeros"]) == 2

    def test_zeros_reais(self):
        zeros = sorted(z.real for z in self.result["zeros"])
        assert zeros == pytest.approx([-2.0, -1.0])

    def test_numero_de_polos(self):
        assert len(self.result["poles"]) == 2

    def test_polos_reais(self):
        poles = sorted(p.real for p in self.result["poles"])
        assert poles == pytest.approx([-4.0, -3.0])


# ---------------------------------------------------------------------------
# Caso 2 — Expandido: (10s²+30s+20) / (s²+7s+12)
# ---------------------------------------------------------------------------

class TestExpandido:
    r"""\\frac{10s^2 + 30s + 20}{s^2 + 7s + 12} — forma polinomial explícita."""

    def setup_method(self):
        self.result = parse_transfer_function(r"\frac{10s^2 + 30s + 20}{s^2 + 7s + 12}")

    def test_numerador(self):
        assert self.result["num"] == pytest.approx([10, 30, 20])

    def test_denominador(self):
        assert self.result["den"] == pytest.approx([1, 7, 12])

    def test_numero_de_zeros(self):
        assert len(self.result["zeros"]) == 2

    def test_numero_de_polos(self):
        assert len(self.result["poles"]) == 2


class TestFatoradoExpandidoEquivalentes:
    """Os casos 1 e 2 são a mesma função — devem produzir resultados idênticos."""

    def test_mesmos_coeficientes(self):
        r1 = parse_transfer_function(r"10\frac{(s+1)(s+2)}{(s+3)(s+4)}")
        r2 = parse_transfer_function(r"\frac{10s^2 + 30s + 20}{s^2 + 7s + 12}")
        assert r1["num"] == pytest.approx(r2["num"])
        assert r1["den"] == pytest.approx(r2["den"])


# ---------------------------------------------------------------------------
# Caso 3 — Misto: (s+1) / (s²+2s+2)
# ---------------------------------------------------------------------------

class TestMisto:
    r"""\\frac{s+1}{s^2+2s+2} — zero real, polos complexos conjugados."""

    def setup_method(self):
        self.result = parse_transfer_function(r"\frac{s+1}{s^2+2s+2}")

    def test_numerador(self):
        assert self.result["num"] == pytest.approx([1, 1])

    def test_denominador(self):
        assert self.result["den"] == pytest.approx([1, 2, 2])

    def test_zero_real(self):
        assert len(self.result["zeros"]) == 1
        assert complex(self.result["zeros"][0]).real == pytest.approx(-1.0)

    def test_polos_complexos_conjugados(self):
        poles = [complex(p) for p in self.result["poles"]]
        assert all(p.real == pytest.approx(-1.0) for p in poles)
        imag_parts = sorted(p.imag for p in poles)
        assert imag_parts == pytest.approx([-1.0, 1.0])


# ---------------------------------------------------------------------------
# Caso 4 — Complexo: 1 / (s²+2s+5)
# ---------------------------------------------------------------------------

class TestComplexo:
    r"""\\frac{1}{s^2+2s+5} — par de polos complexos conjugados."""

    def setup_method(self):
        self.result = parse_transfer_function(r"\frac{1}{s^2+2s+5}")

    def test_numerador(self):
        assert self.result["num"] == pytest.approx([1])

    def test_denominador(self):
        assert self.result["den"] == pytest.approx([1, 2, 5])

    def test_polos_parte_real(self):
        poles = [complex(p) for p in self.result["poles"]]
        assert all(p.real == pytest.approx(-1.0) for p in poles)

    def test_polos_parte_imaginaria(self):
        poles = [complex(p) for p in self.result["poles"]]
        imag_parts = sorted(p.imag for p in poles)
        assert imag_parts == pytest.approx([-2.0, 2.0])


# ---------------------------------------------------------------------------
# Caso 5 — Ganho negativo: -5 / (s+1)
# ---------------------------------------------------------------------------

class TestGanhoNegativo:
    r"""-\\frac{5}{s+1} — ganho negativo."""

    def setup_method(self):
        self.result = parse_transfer_function(r"-\frac{5}{s+1}")

    def test_numerador_negativo(self):
        assert self.result["num"] == pytest.approx([-5])

    def test_denominador(self):
        assert self.result["den"] == pytest.approx([1, 1])

    def test_sem_zeros(self):
        assert self.result["zeros"] == []

    def test_polo_real(self):
        assert len(self.result["poles"]) == 1
        assert complex(self.result["poles"][0]) == pytest.approx(-1 + 0j)
