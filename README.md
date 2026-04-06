# BodeViz

Ferramenta para visualização de diagramas de Bode

Com o BodeViz, você pode:

- inserir uma funcao de transferencia em LaTeX;
- visualizar Diagrama de Bode (magnitude e fase);
- visualizar resposta ao degrau;
- visualizar e interagir com polos e zeros no plano s.

![screenshot](screenshot.png)

## Publico-alvo

Este README e voltado para uso geral do aplicativo.

- Se você quer apenas usar o app, veja as seções de execução e exportação.
- Se você quer contribuir no codigo, consulte a documentacao tecnica em [docs](docs).

## Requisitos

### Para executar em desenvolvimento (rodar pela fonte)

- Node.js 20+ e npm
- Rust toolchain (para Tauri)
- Microsoft Edge WebView2 Runtime (Windows 10/11)

### Para testes Python (opcional para usuarios finais)

- Python 3.13+
- uv (gerenciador de ambiente/pacotes)

## Instalacao

Na raiz do projeto:

```bash
npm install
```

Se for executar testes Python:

```bash
uv sync
```

## Como executar

### Aplicativo desktop (Tauri)

```bash
npm run tauri dev
```

### Apenas frontend no navegador

```bash
npm run dev
```

O frontend roda em `http://localhost:1420/` (porta fixa usada pelo Tauri no modo dev).

## Exportar executavel (Windows)

Para gerar build de distribuição:

```bash
npm run tauri build
```

Com a configuração atual, o bundle principal e gerado em:

- `src-tauri/target/release/bundle/nsis/`

Normalmente você encontrara ali o instalador `.exe` do BodeViz.

## Comandos rapidos

- `npm run tauri dev`: executa app desktop em modo desenvolvimento
- `npm run dev`: executa somente frontend
- `npm run build`: gera build do frontend
- `npm run tauri build`: gera build desktop para distribuicao
- `npm run check`: validação de tipos Svelte/TypeScript
- `npm run test`: testes frontend (Vitest)
- `uv run pytest`: testes Python

## Observacoes

- Na primeira execução, o carregamento pode ser mais lento devido ao download inicial do Pyodide e pacotes Python no WebView.
- O motor matematico roda no proprio WebView (Pyodide), sem dependencia de servidor Python local durante o uso normal do app.

## Documentacao tecnica

Para arquitetura, APIs internas e manutenção, consulte:

- [docs](docs)

## TODO:
- [x] Deixar os polos e zeros arrastáveis.
- [ ] Atualizar a função de transferência ao arrastar os polos e zeros.
- [ ] Implementar o cursor para navegação no diagrama, podendo consultar magnitude em dB, ganho em vezes e deslocamento de fase.
- [ ] Inserir campo para entrada de sinal de entrada no domínio do tempo, $x(t)$, com suporte a função $u(t)$.
- [ ] Plotar a saída $y(t)$ quando o sinal $x(t)$ for aplicado no sistema.
- [ ] Atualizar logos
- [ ] Configurar compilação multiplataforma 