import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// No `uuid`/`mime` alias — see vitest.config.ts for why (measured, task 5.4).
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/vitest-setup.ts'],
    isolate: true,
    restoreMocks: true,
    include: ['test/**/*.e2e-spec.ts'],
  },
});
