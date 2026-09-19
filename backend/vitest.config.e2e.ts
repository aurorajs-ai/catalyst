import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// No `uuid`/`mime` alias — see vitest.config.ts for why (measured, task 5.4).
export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    // Still load-bearing after the type: module flip (re-measured, task 7.6): `graphql`'s
    // package.json has no `exports` map, only `main` (CJS) and `module` (ESM), with no
    // guarantee both point at the same instance. Vite resolves our own `import … from
    // 'graphql'` to the `.mjs` build while `@nestjs/graphql`'s dist keeps `require('graphql')`
    // on the `.js` build — two physical `GraphQLSchema`/`GraphQLInputObjectType` classes. Forcing
    // both sides onto the same file closes the split.
    alias: [{ find: /^graphql$/, replacement: 'graphql/index.js' }],
  },
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/vitest-setup.ts'],
    isolate: true,
    restoreMocks: true,
    include: ['test/**/*.e2e-spec.ts'],
  },
});
