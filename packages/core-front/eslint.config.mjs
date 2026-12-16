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
        ...globals.browser,
        ...globals.jest,
      },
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
      // This package is the FRAMEWORK; `frontend/` is the SOLUTION that
      // consumes it. The dependency runs one way only. While the two lived
      // in separate repositories that was guaranteed physically; sharing a
      // repository removes the guarantee, so it is enforced here instead.
      //
      // The rule lives in THIS config, not the frontend's: the frontend runs
      // no ESLint at all in this repository, so a rule declared there would
      // evaluate nothing.
      //
      // Same dependency direction enforced for `packages/core-back` against
      // `backend/src/@app/**` (see that package's eslint.config.mjs). There
      // is no alias case here — unlike the backend's `@app/*`/`@api/*`/etc.,
      // `frontend/` declares no path alias that resolves into its own
      // `src/app/`, so the relative-path pattern is the only escape route.
      // ─────────────────────────────────────────────────────────────────────
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/frontend/src/app/**'],
              message:
                'The framework package cannot import solution code. Invert the dependency: declare a port here and let the solution supply the adapter.',
            },
            {
              group: [
                '@spartan-ng/**',
                '@ionic/**',
                'ionicons',
                'ionicons/**',
                '@capacitor/**',
              ],
              message:
                "The framework package serves the web and the mobile application, so it cannot depend on either one's UI library or native shell. Keep the UI in the application and pass data or a port in.",
            },
            {
              // `environments/environment` is how the web application imports it (a `baseUrl`
              // path, not a relative one); the others cover the relative spellings.
              group: [
                'environments/**',
                '**/environments/**',
                '**/environment',
                '**/environment.*',
              ],
              message:
                'The framework package cannot read an application environment. Receive the value as a parameter or a provider instead.',
            },
          ],
        },
      ],
      // The package must run where `localStorage` does not exist or must not be used (native
      // storage, server rendering). Storage belongs to the application, behind a port.
      'no-restricted-globals': [
        'error',
        {
          name: 'localStorage',
          message:
            'The framework package cannot use browser storage. Receive a storage port instead.',
        },
        {
          name: 'sessionStorage',
          message:
            'The framework package cannot use browser storage. Receive a storage port instead.',
        },
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis'].flatMap((object) =>
          ['localStorage', 'sessionStorage'].map((property) => ({
            object,
            property,
            message:
              'The framework package cannot use browser storage. Receive a storage port instead.',
          })),
        ),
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
    },
  },
);
