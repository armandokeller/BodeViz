# Engine Numerico (python/engine_numeric.py)

## Objetivo

Calcular respostas numericas da funcao de transferencia a partir de coeficientes polinomiais.

Atualmente o modulo expoe duas rotinas:

- Diagrama de Bode (magnitude/fase);
- Resposta ao degrau unitario.

## API publica

### compute_bode(num, den, w=None, n_points=500) -> dict

Entrada:

- num: list[float], coeficientes do numerador (ordem decrescente)
- den: list[float], coeficientes do denominador (ordem decrescente)
- w: frequencias em rad/s (opcional)
- n_points: pontos no intervalo automatico

Saida:

| Campo | Tipo | Descricao |
|---|---|---|
| frequencies | list[float] | Frequencias em rad/s |
| magnitude_db | list[float] | Magnitude em dB |
| phase_deg | list[float] | Fase em graus (com unwrap) |

### compute_step_response(num, den, t_end=None, n_points=500) -> dict

Entrada:

- num: list[float], coeficientes do numerador
- den: list[float], coeficientes do denominador
- t_end: tempo final da simulacao (opcional)
- n_points: quantidade de amostras

Saida:

| Campo | Tipo | Descricao |
|---|---|---|
| time | list[float] | Instantes em segundos |
| response | list[float] | Amplitude da resposta ao degrau |

## Notas de implementacao

- Usa scipy.signal.TransferFunction para modelagem continua.
- Bode usa scipy.signal.freqs.
- Fase e normalizada com numpy.unwrap para evitar saltos de 360 graus.
- Quando t_end nao e fornecido, a rotina de degrau estima automaticamente um horizonte de simulacao a partir do polo mais lento.

## Dependencias

- scipy
- numpy
