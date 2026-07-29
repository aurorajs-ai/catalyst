import { includeIgnoreFile } from '@eslint/compat';
import oclif from 'eslint-config-oclif';
import prettier from 'eslint-config-prettier';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const gitignorePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '.gitignore',
);

export default [
  includeIgnoreFile(gitignorePath),
  {
    ignores: [
      'src/templates/backend/application/**',
      'src/templates/backend/packages/**',
      'src/templates/frontend/application/**',
      'src/templates/frontend/packages/**',
    ],
  },
  ...oclif,
  prettier,
  {
    rules: {
      '@stylistic/lines-between-class-members': 'off',
    },
  },
  {
    files: ['src/deploy/adapters/**/*.ts'],
    rules: {
      // External APIs (Plesk, IONOS) require snake_case field names
      camelcase: 'off',
      // fetch is stable in Node 18+; the lint rule hasn't caught up
      'n/no-unsupported-features/node-builtins': 'off',
    },
  },
  {
    files: ['src/sheets/**/*.ts'],
    rules: {
      // googleapis types use snake_case (sheets_v4)
      camelcase: 'off',
      // cpSync is stable in Node 18+
      'n/no-unsupported-features/node-builtins': 'off',
      // Sequential Google Sheets API calls are intentional
      'no-await-in-loop': 'off',
    },
  },
  {
    // Monorepo template payload: shipped verbatim into scaffolded projects and
    // executed there (tsx / node --test / Claude Code hooks). Its import graph
    // (fast-glob, scripts/_catalog-runtime/*, scripts/harness-rules/*) exists
    // only in the DOWNSTREAM repo — several imported paths are not even part
    // of this template tree — so no resolver configuration can make them
    // resolvable from this repo.
    // `n/no-extraneous-import` needs the same override, and only since the
    // `consolidate-cli-into-monorepo` subtree move: this package's own
    // `package.json` never declared `fast-glob` (correctly — it belongs to
    // the scaffolded app, not to the CLI), but pnpm's workspace-wide hoisting
    // now makes it resolvable from here via the ROOT's devDependency, so the
    // rule starts treating it as "installed but undeclared" instead of
    // leaving it to `import/no-unresolved` (already off, above).
    files: ['src/templates/monorepo/**/*.{ts,js,mjs}'],
    rules: {
      'import/no-unresolved': 'off',
      'n/no-extraneous-import': 'off',
    },
  },
  {
    // Script/hook ENTRYPOINTS where the process exit code IS the contract:
    // Claude Code hooks signal allow/block through exit codes (2 = block),
    // and the business-rules scripts are CI gates whose callers branch on the
    // exit code. Throwing instead would change the observable contract.
    // Scoped to entrypoint globs only — process.exit anywhere else in src/
    // remains an error.
    files: [
      '.claude/scripts/**/*.ts',
      'src/templates/monorepo/.claude/hooks/**/*.ts',
      'src/templates/monorepo/.claude/scripts/**/*.ts',
      'src/templates/monorepo/scripts/**/*.ts',
    ],
    rules: {
      'n/no-process-exit': 'off',
      'unicorn/no-process-exit': 'off',
    },
  },
];
