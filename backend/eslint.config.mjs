// @ts-check
import eslint from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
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
      'prettier/prettier': ['error', { endOfLine: 'auto', tabWidth: 2 }],
    },
  },
  // ── Cross-BC isolation (HR-BRIDGES-002, section "Enforcement mecánico") ──
  // This block checks EXACTLY what the rule declares as mechanically enforced,
  // and only for targets under `@app/**` with a string-literal specifier:
  //   - files under a folder named application/, infrastructure/ or domain/ of
  //     `@app/<bc>` (other than an E1 field-schema) import nothing from another
  //     `@app/<other-bc>`;
  //   - E1: a `domain/**/*.field-schema.ts` imports from another `@app/<other-bc>`
  //     only its domain/;
  //   - E2: `@config/drizzle/aurora-drizzle-schema.ts` imports from `@app` only a
  //     BC-root `*.relations.ts`.
  // Declared limit, NOT an exemption: other files of `@app/<bc>/` (e.g. `shared/`,
  // `<bc>.relations.ts`), all of `@api/**`, any other file outside `@app/**`
  // except the assembly point (e.g. `@bridges/**`, other `@config/` files), and
  // imports whose target is `@api/**` or `@bridges/**` are not linted here. The rule still applies to them by
  // review; do not read a clean run as proof that they comply.
  //
  // Element order matters (first match wins): `domain` must precede
  // `application` because `o-auth` has a MODULE named `application`, so
  // `@app/o-auth/application/domain` would otherwise classify as behavioral
  // and flag every generated field-schema that targets it.
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/@app/**/*.ts', 'src/@config/drizzle/aurora-drizzle-schema.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: {
          project: `${import.meta.dirname}/tsconfig.json`,
        },
      },
      'boundaries/root-path': import.meta.dirname,
      // The plugin default is `import` only; a re-export or a dynamic `import()` would cross
      // silently while the rule states "imports nothing".
      'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import', 'require'],
      'boundaries/elements': [
        {
          type: 'drizzle-assembly',
          mode: 'full',
          pattern: 'src/@config/drizzle/aurora-drizzle-schema.ts',
        },
        {
          type: 'app-relations',
          mode: 'full',
          pattern: 'src/@app/*/*.relations.ts',
          capture: ['bc'],
        },
        {
          type: 'app-field-schema',
          mode: 'full',
          pattern: 'src/@app/*/**/domain/**/*.field-schema.ts',
          capture: ['bc'],
        },
        { type: 'app-domain', mode: 'full', pattern: 'src/@app/*/**/domain/**', capture: ['bc'] },
        {
          type: 'app-behavioral',
          mode: 'full',
          pattern: 'src/@app/*/**/{application,infrastructure}/**',
          capture: ['bc'],
        },
        { type: 'app-other', mode: 'full', pattern: 'src/@app/*/**', capture: ['bc'] },
      ],
    },
    rules: {
      'boundaries/element-types': [
        'error',
        {
          default: 'allow',
          rules: [
            {
              from: ['app-behavioral', 'app-domain'],
              disallow: [
                ['app-relations', { bc: '!${from.bc}' }],
                ['app-field-schema', { bc: '!${from.bc}' }],
                ['app-domain', { bc: '!${from.bc}' }],
                ['app-behavioral', { bc: '!${from.bc}' }],
                ['app-other', { bc: '!${from.bc}' }],
              ],
              message:
                'Cross-BC import forbidden: "${from.bc}" cannot import from "@app/${target.bc}". Route the dependency through a @bridges/ port (HR-BRIDGES-002).',
            },
            {
              from: ['app-field-schema'],
              disallow: [
                ['app-relations', { bc: '!${from.bc}' }],
                ['app-behavioral', { bc: '!${from.bc}' }],
                ['app-other', { bc: '!${from.bc}' }],
              ],
              message:
                'Cross-BC import forbidden: a field-schema of "${from.bc}" may import only the domain/ of "@app/${target.bc}" (HR-BRIDGES-002, E1).',
            },
            {
              from: ['drizzle-assembly'],
              disallow: ['app-field-schema', 'app-domain', 'app-behavioral', 'app-other'],
              message:
                'The cross-BC relations assembly point may import from @app only a BC-root "<bc>.relations" module (HR-BRIDGES-002, E2).',
            },
          ],
        },
      ],
    },
  },
);
