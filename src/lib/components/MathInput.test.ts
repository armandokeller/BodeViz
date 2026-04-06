import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/svelte";
import MathInput from "./MathInput.svelte";

// MathLive tenta registrar web components com APIs de browser não disponíveis no jsdom
vi.mock("mathlive", () => ({}));

describe("MathInput", () => {
  it("renderiza o elemento math-field", () => {
    const { container } = render(MathInput);
    expect(container.querySelector("math-field")).not.toBeNull();
  });

  it("passa o valor inicial para o math-field", () => {
    const { container } = render(MathInput, { props: { value: String.raw`\frac{1}{s+1}` } });
    const mathField = container.querySelector("math-field") as HTMLElement;
    expect(mathField.getAttribute("value")).toBe(String.raw`\frac{1}{s+1}`);
  });

  describe("atualização em tempo real", () => {
    let container: HTMLElement;
    let onchange: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      onchange = vi.fn();
      ({ container } = render(MathInput, { props: { onchange } }));
    });

    it("chama onchange ao disparar evento input", () => {
      const mathField = container.querySelector("math-field") as HTMLElement & { value: string };
      mathField.value = String.raw`\frac{1}{s+1}`;
      fireEvent.input(mathField);
      expect(onchange).toHaveBeenCalledTimes(1);
    });

    it("onchange recebe o latex atual do campo", () => {
      const mathField = container.querySelector("math-field") as HTMLElement & { value: string };
      mathField.value = String.raw`\frac{1}{s+1}`;
      fireEvent.input(mathField);
      expect(onchange).toHaveBeenCalledWith(String.raw`\frac{1}{s+1}`);
    });

    it("atualiza para cada keystroke (tempo real)", () => {
      const mathField = container.querySelector("math-field") as HTMLElement & { value: string };

      mathField.value = "s";
      fireEvent.input(mathField);

      mathField.value = "s+";
      fireEvent.input(mathField);

      mathField.value = String.raw`s+\frac{1}{s}`;
      fireEvent.input(mathField);

      expect(onchange).toHaveBeenCalledTimes(3);
      expect(onchange).toHaveBeenLastCalledWith(String.raw`s+\frac{1}{s}`);
    });
  });
});
