# Diagrama de Bode (UI + wrapper)

## Arquitetura

```text
BodePlot.svelte
    -> createBodeChart(...) em src/lib/visualization/bodeChart.ts
            -> JSXGraph (2 boards: magnitude e fase)
```

## Responsabilidades

### BodePlot.svelte

- receber dados numericos prontos;
- criar e destruir os boards de forma reativa;
- repassar configuracoes de unidade de frequencia;
- repassar marcador de frequencia destacado (hover cruzado com plano s).

### bodeChart.ts

- converter frequencia para eixo logaritmico;
- suportar duas unidades de eixo x:
    - rad/s
    - Hz
- desenhar ticks principais por decada e secundarios intermediarios;
- desenhar curvas de magnitude e fase;
- exibir/remover linha vertical de marcador em ambos os paineis.

## API principal do wrapper

- createBodeChart(magnitudeEl, phaseEl, data, config)
- instance.setFrequencyMarker(frequency | null)
- instance.destroy()

## Observacao de design

JSXGraph nao oferece eixo logaritmico nativo para esse caso, entao a transformacao log10 e feita manualmente antes do plot.
