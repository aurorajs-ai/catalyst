import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Real-model contract suite of the assistant: needs `ANTHROPIC_API_KEY`, spends money, and is never
// run by CI or by `pnpm test`. Same resolution setup as vitest.config.e2e.ts; no database is booted,
// so no setup file is loaded. One file at a time so the calls do not compete for the rate limit.
export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: [{ find: /^graphql$/, replacement: 'graphql/index.js' }],
  },
  test: {
    globals: true,
    environment: 'node',
    isolate: true,
    include: ['test/assistant-contract/**/*.contract-spec.ts'],
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 3_600_000,
    hookTimeout: 600_000,
  },
});
