# Documentacao Tecnica do BodeViz

Esta pasta contem documentacao para contribuidores e mantenedores.

## Como navegar

- [engine_symbolic.md](engine_symbolic.md): parser simbolico e extracao de num/den/polos/zeros
- [engine_numeric.md](engine_numeric.md): calculos numericos de Bode e resposta ao degrau
- [pyodideService.md](pyodideService.md): ponte TypeScript entre frontend e engines Python
- [MathInput.md](MathInput.md): entrada LaTeX com MathLive
- [parser_symbolic.md](parser_symbolic.md): fluxo de parsing matematico
- [bode_plot.md](bode_plot.md): detalhes do grafico de Bode com JSXGraph
- [asymptotes.md](asymptotes.md): regras para assintotas a partir de polos/zeros

## Escopo desta documentacao

Esta documentacao e voltada para:

- entendimento de arquitetura;
- manutencao dos modulos;
- evolucao de funcionalidades com menor risco de regressao.

Nao substitui o README da raiz, que e focado em uso geral do projeto.

## Convencoes do projeto

- SymPy como fonte unica da verdade simbolica.
- Sem regex para parsing matematico.
- Separacao por camadas: simbolico -> numerico -> visualizacao.
- Pyodide executa no WebView (cliente), sem backend Python dedicado para uso do app.
