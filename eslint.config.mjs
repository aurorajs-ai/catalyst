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
];
