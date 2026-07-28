// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      'prettier/prettier': ['error', { endOfLine: 'auto', tabWidth: 2 }],
      // ─────────────────────────────────────────────────────────────────────
      // Framework/solution boundary.
      //
      // This package is the FRAMEWORK; `backend/` is the SOLUTION that consumes
      // it. The dependency runs one way only. While the two lived in separate
      // repositories that was guaranteed physically; sharing a repository
      // removes the guarantee, so it is enforced here instead.
      //
      // The rule lives in THIS config, not the backend's: the backend lints
      // `{src,apps,libs,test}/**` relative to its own directory and never
      // visits this package, so a rule declared there would evaluate nothing.
      //
      // Same dependency direction HR-PORTS-001 establishes for `@aurora ↔ app`,
      // applied one level up at the package boundary.
      // ─────────────────────────────────────────────────────────────────────
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/backend/src/**', '@app/*', '@api/*', '@bridges/*', '@config/*'],
              message:
                'The framework package cannot import solution code. Invert the dependency: declare a port here and let the solution supply the adapter.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.spec.ts'],
    rules: {
      // Jest matchers are commonly referenced as unbound method expressions
      // (e.g. `expect(x.fn).toHaveBeenCalled()`) — safe in test context.
      '@typescript-eslint/unbound-method': 'off',
      // Test stubs often declare `async` to match the handler signature
      // even when the body has nothing to await.
      '@typescript-eslint/require-await': 'off',
      // Method decorators in this codebase (e.g. @Format) wrap sync methods
      // into async at runtime; awaiting the sync-typed return is correct in
      // practice but TS can't see through the decorator. Allow it in tests.
      '@typescript-eslint/await-thenable': 'off',
    },
  },
);
