import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Compiles the runes of the .svelte.ts stores.
  plugins: [svelte({ configFile: false })],
  test: {
    include: ['src/**/*.test.ts'],
    // Tests that need DOM APIs (e.g. DOMParser) opt in with `@vitest-environment happy-dom`.
    environment: 'node',
  },
});
