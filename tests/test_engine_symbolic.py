"""Testes para o engine simbólico (SymPy)."""
import pytest
from python.engine_symbolic import parse_transfer_function


class TestParsePolo1Real:
    """H(s) = 1/(s+1) — polo real simples."""

    def setup_method(self):
        self.result = parse_transfer_function(r"\frac{1}{s+1}")

    def test_numerador(self):
        assert self.result["num"] == [1]

    def test_denominador(self):
        assert self.result["den"] == [1, 1]

    def test_zeros(self):
        assert self.result["zeros"] == []

    def test_polo(self):
        assert len(self.result["poles"]) == 1
        assert complex(self.result["poles"][0]) == pytest.approx(-1 + 0j)


class TestParseDoisPolosReais:
    """H(s) = 1/(s^2 + 3s + 2) — dois polos reais."""

    def setup_method(self):
        self.result = parse_transfer_function(r"\frac{1}{s^2 + 3s + 2}")

    def test_numerador(self):
        assert self.result["num"] == [1]

    def test_denominador(self):
        assert self.result["den"] == [1, 3, 2]

    def test_zeros(self):
        assert self.result["zeros"] == []

    def test_polos(self):
        poles = [complex(p) for p in self.result["poles"]]
        assert pytest.approx(sorted(p.real for p in poles)) == [-2.0, -1.0]
        assert all(p.imag == pytest.approx(0) for p in poles)


class TestParsePolosComplexos:
    """H(s) = 1/(s^2 + 2s + 5) — par de polos complexos conjugados."""

    def setup_method(self):
        self.result = parse_transfer_function(r"\frac{1}{s^2 + 2s + 5}")

    def test_numerador(self):
        assert self.result["num"] == [1]

    def test_denominador(self):
        assert self.result["den"] == [1, 2, 5]

    def test_zeros(self):
        assert self.result["zeros"] == []

    def test_polos_parte_real(self):
        poles = [complex(p) for p in self.result["poles"]]
        assert all(p.real == pytest.approx(-1.0) for p in poles)

    def test_polos_parte_imaginaria(self):
        poles = [complex(p) for p in self.result["poles"]]
        imag_parts = sorted(p.imag for p in poles)
        assert imag_parts == pytest.approx([-2.0, 2.0])
