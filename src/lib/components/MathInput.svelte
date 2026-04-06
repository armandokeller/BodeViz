<script lang="ts">
  import "mathlive";

  interface Props {
    /** Valor LaTeX atual do campo. Suporta bind:value. */
    value?: string;
    /** Chamado a cada mudança no campo (tempo real). */
    onchange?: (latex: string) => void;
  }

  let { value = $bindable(""), onchange }: Props = $props();

  function handleInput(e: Event) {
    const latex = (e.target as HTMLElement & { value: string }).value;
    value = latex;
    onchange?.(latex);
  }
</script>

<math-field {value} oninput={handleInput}></math-field>
