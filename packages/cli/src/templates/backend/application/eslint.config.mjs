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
  // ── Aislamiento cross-BC (HR-BRIDGES-001) ────────────────────────────────
  // Ningún archivo de las CAPAS DE COMPORTAMIENTO de un BC (application/ e
  // infrastructure/) puede importar de otro `@app/<other-bc>`: las dependencias
  // cross-BC se enrutan por un port de `@bridges/`.
  //
  // Alcance deliberado — solo se vigila `from: ['app-behavioral']`. La capa
  // `domain/` queda EXENTA a propósito: los `*.field-schema.ts` generados por
  // `catalyst generate` referencian legítimamente el `FieldSchema` de otro BC
  // para describir relaciones (eager-load del Query DSL). Vigilar `domain/`
  // metería falsos positivos NO arreglables (el generador los reintroduce en
  // cada regen). Se prefiere robustez ante el codegen a cerrar el hueco teórico
  // de un fichero de dominio hand-written que importe cross-BC (hoy: cero casos).
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/@app/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: {
          project: `${import.meta.dirname}/tsconfig.json`,
        },
      },
      'boundaries/root-path': import.meta.dirname,
      'boundaries/elements': [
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
              from: ['app-behavioral'],
              disallow: [
                ['app-behavioral', { bc: '!${from.bc}' }],
                ['app-other', { bc: '!${from.bc}' }],
              ],
              message:
                'Cross-BC prohibido: comportamiento de "${from.bc}" no puede importar de "@app/${target.bc}". Enruta la dependencia por un port de @bridges/ (HR-BRIDGES-001).',
            },
          ],
        },
      ],
    },
  },
);
