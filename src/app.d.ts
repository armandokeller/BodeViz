// Declarações globais para o SvelteKit e web components customizados.
// See https://kit.svelte.dev/docs/types#app

import type { HTMLAttributes } from "svelte/elements";

declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    // interface Platform {}
  }
}

declare module "svelte/elements" {
  interface SvelteHTMLElements {
    "math-field": HTMLAttributes<HTMLElement> & {
      value?: string;
      oninput?: (event: Event & { target: HTMLElement & { value: string } }) => void;
    };
  }
}

export {};
