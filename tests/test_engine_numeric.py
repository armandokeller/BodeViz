"""Testes para o engine numérico (SciPy) — cálculo do Diagrama de Bode e Resposta ao Degrau."""
import pytest
from python.engine_numeric import compute_bode, compute_step_response


class TestBodeFormatoSaida:
    """Verifica que a saída tem a estrutura correta."""

    def setup_method(self):
        # H(s) = 1/(s+1)
        self.result = compute_bode(num=[1], den=[1, 1])

    def test_chave_frequencies(self):
        assert "frequencies" in self.result

    def test_chave_magnitude_db(self):
        assert "magnitude_db" in self.result

    def test_chave_phase_deg(self):
        assert "phase_deg" in self.result

    def test_listas_mesmo_tamanho(self):
        assert len(self.result["frequencies"]) == len(self.result["magnitude_db"])
        assert len(self.result["frequencies"]) == len(self.result["phase_deg"])

    def test_frequencias_positivas(self):
        assert all(f > 0 for f in self.result["frequencies"])


class TestBodeCriterioAceite:
    """H(s) = 1/(s+1) — critério de aceite do SDD."""

    def setup_method(self):
        # Força frequência exata de 1 rad/s para verificar o critério
        self.result = compute_bode(num=[1], den=[1, 1], w=[1.0])

    def test_magnitude_em_1_rad_s(self):
        # |H(1j)| = 1/sqrt(2) → -3.0103 dB
        assert self.result["magnitude_db"][0] == pytest.approx(-3.0103, abs=0.01)

    def test_fase_em_1_rad_s(self):
        # ∠H(1j) = -arctan(1) = -45°
        assert self.result["phase_deg"][0] == pytest.approx(-45.0, abs=0.1)


class TestBodeIntervaloDefault:
    """Verifica que o intervalo default é útil para controle (0.01–100 rad/s)."""

    def setup_method(self):
        self.result = compute_bode(num=[1], den=[1, 1])

    def test_frequencia_minima(self):
        assert min(self.result["frequencies"]) <= 0.01

    def test_frequencia_maxima(self):
        assert max(self.result["frequencies"]) >= 100


class TestStepResponseFormatoSaida:
    """Verifica que a saída tem a estrutura correta."""

    def setup_method(self):
        # H(s) = 1/(s+1)
        self.result = compute_step_response(num=[1], den=[1, 1])

    def test_chave_time(self):
        assert "time" in self.result

    def test_chave_response(self):
        assert "response" in self.result

    def test_listas_mesmo_tamanho(self):
        assert len(self.result["time"]) == len(self.result["response"])

    def test_tempo_inicia_em_zero(self):
        assert self.result["time"][0] == pytest.approx(0.0)

    def test_tempo_crescente(self):
        t = self.result["time"]
        assert all(t[i] < t[i + 1] for i in range(len(t) - 1))


class TestStepResponseCriterioAceite:
    """H(s) = 1/(s+1) — resposta ao degrau é 1 - e^(-t)."""

    def setup_method(self):
        # t_end fixo para testes determinísticos
        self.result = compute_step_response(num=[1], den=[1, 1], t_end=5.0)

    def test_resposta_inicial_zero(self):
        # y(0) = 0 para sistema sem termo direto
        assert self.result["response"][0] == pytest.approx(0.0, abs=1e-6)

    def test_resposta_converge_para_1(self):
        # y(∞) → 1 (ganho DC = 1)
        assert self.result["response"][-1] == pytest.approx(1.0, abs=0.01)

    def test_resposta_em_t1(self):
        # y(1) = 1 - e^(-1) ≈ 0.6321
        t = self.result["time"]
        y = self.result["response"]
        # Interpolação simples: encontra índice mais próximo de t=1
        idx = min(range(len(t)), key=lambda i: abs(t[i] - 1.0))
        assert y[idx] == pytest.approx(1 - 2.718**-1, abs=0.02)


class TestStepResponseTEnd:
    """Verifica controle do intervalo de tempo."""

    def test_t_end_customizado(self):
        result = compute_step_response(num=[1], den=[1, 1], t_end=2.0)
        assert result["time"][-1] == pytest.approx(2.0, abs=0.01)

    def test_t_end_automatico_nao_lanca(self):
        """Sem t_end, a função estima automaticamente e não falha."""
        result = compute_step_response(num=[1], den=[1, 1])
        assert len(result["time"]) > 1
