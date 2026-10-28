import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Volume/throughput measurements, never run by CI or by `pnpm test`. Same resolution setup as
// vitest.config.e2e.ts; one worker and one file at a time so the specs never compete for the
// database, Redis or CPU they are measuring.
export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    // See vitest.config.e2e.ts: forces `graphql` onto a single physical instance.
    alias: [{ find: /^graphql$/, replacement: 'graphql/index.js' }],
  },
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/vitest-setup.ts'],
    isolate: true,
    restoreMocks: true,
    include: ['test/load/**/*.load-spec.ts'],
    fileParallelism: false,
    maxWorkers: 1,
    // A queue drain takes as long as `LOAD_QUEUE_TIMEOUT_MS` (the spec sets its own test timeout).
    testTimeout: 3_600_000,
    hookTimeout: 3_600_000,
  },
});
