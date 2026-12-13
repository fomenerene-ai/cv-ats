import { defineConfig } from 'vitest/config';

/** Prompts contre la vraie API : manuel, jamais en CI. */
export default defineConfig({
  test: { environment: 'node', include: ['tests/reel/**/*.test.ts'] },
});
