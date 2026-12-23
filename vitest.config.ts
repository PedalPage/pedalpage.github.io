import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Tests that need DOM APIs (e.g. DOMParser) opt in with `@vitest-environment happy-dom`.
    environment: 'node',
  },
});
