"""
Engine numérico do BodeViz.

Responsabilidade única: receber coeficientes polinomiais (num/den)
e retornar os dados numéricos do Diagrama de Bode (magnitude em dB e fase em graus).

Os coeficientes de entrada devem ser derivados do engine_symbolic.py,
garantindo que SymPy seja sempre a fonte única da verdade.
"""

import numpy as np
from scipy import signal as _signal


def compute_bode(
    num: list[float],
    den: list[float],
    w: list[float] | None = None,
    n_points: int = 500,
) -> dict:
    """
    Calcula o Diagrama de Bode para uma função de transferência em tempo contínuo.

    Args:
        num: Coeficientes do numerador em ordem decrescente de s.
        den: Coeficientes do denominador em ordem decrescente de s.
        w: Lista de frequências (rad/s) a avaliar. Se None, usa intervalo
           logarítmico de 0.01 a 100 rad/s com `n_points` pontos.
        n_points: Número de pontos no intervalo default. Ignorado se `w` for fornecido.

    Returns:
        Dicionário com as chaves:
          - "frequencies":  list[float] — frequências em rad/s
          - "magnitude_db": list[float] — magnitude em dB
          - "phase_deg":    list[float] — fase em graus
    """
    system = _signal.TransferFunction(num, den)

    if w is not None:
        w_array = np.array(w, dtype=float)
    else:
        w_array = np.logspace(-2, 2, n_points)

    w_out, H = _signal.freqs(system.num, system.den, worN=w_array)

    magnitude_db = 20 * np.log10(np.abs(H))
    phase_deg = np.degrees(np.unwrap(np.angle(H)))

    return {
        "frequencies": w_out.tolist(),
        "magnitude_db": magnitude_db.tolist(),
        "phase_deg": phase_deg.tolist(),
    }


def compute_step_response(
    num: list[float],
    den: list[float],
    t_end: float | None = None,
    n_points: int = 500,
) -> dict:
    """
    Calcula a resposta ao degrau unitário de uma função de transferência contínua.

    Args:
        num: Coeficientes do numerador em ordem decrescente de s.
        den: Coeficientes do denominador em ordem decrescente de s.
        t_end: Instante final da simulação em segundos. Se None, estima
               automaticamente como 8× a constante de tempo do polo mais lento.
        n_points: Número de pontos no intervalo de tempo.

    Returns:
        Dicionário com as chaves:
          - "time":     list[float] — instantes de tempo em segundos
          - "response": list[float] — amplitude da resposta ao degrau
    """
    system = _signal.TransferFunction(num, den)

    if t_end is None:
        poles = np.roots(den)
        real_parts = np.abs(np.real(poles[np.real(poles) < -1e-9]))
        t_end = 8.0 / real_parts.min() if real_parts.size > 0 else 10.0

    t = np.linspace(0.0, float(t_end), n_points)
    t_out, y_out = _signal.step(system, T=t)

    return {
        "time": t_out.tolist(),
        "response": y_out.tolist(),
    }
