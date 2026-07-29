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
    // These four directories are the packager's OWN generated mirror of `backend/`,
    // `frontend/` and the workspace root (see `scripts/packager/**`) — files authored under
    // THIS repository's conventions, not the CLI's. Linting them against `eslint-config-oclif`
    // checks the wrong style guide against someone else's code. `src/templates/monorepo/**` was
    // originally exempted from only two import-resolution rules (see the removed override this
    // replaced) instead of a full ignore like its three siblings; that gap was invisible while
    // the mirror was stale (last regenerated 2026-07-14) and surfaced 331 errors — mostly
    // `perfectionist/*` and `unicorn/*` stylistic preferences — the moment a real regeneration
    // (`consolidate-cli-into-monorepo`, group 4) pulled in two weeks plus two consolidations of
    // drift. Full ignore, matching the other three, closes that gap instead of chasing rules
    // one at a time.
    ignores: [
      'src/templates/backend/application/**',
      'src/templates/backend/packages/**',
      'src/templates/frontend/application/**',
      'src/templates/frontend/packages/**',
      'src/templates/monorepo/**',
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
];
