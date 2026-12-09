import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// No `uuid`/`mime` alias: Jest's moduleNameMapper needed doubles because ts-jest's CommonJS
// transform could not require() either pure-ESM package. Vitest loads real ESM natively, and
// measured (task 5.4): removing both aliases still leaves 244/244 files and 2151/2151 tests
// green — no suite depends on either double's fake behaviour, so neither one is ported.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/vitest-setup.ts'],
    isolate: true,
    restoreMocks: true,
    include: [
      'src/**/*.spec.ts',
      'scripts/**/*.spec.ts',
      'test/load/**/*.spec.ts',
      'test/assistant-contract/**/*.spec.ts',
    ],
  },
});
