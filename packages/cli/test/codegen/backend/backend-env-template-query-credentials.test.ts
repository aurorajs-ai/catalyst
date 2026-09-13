/**
 * Contract test for the scaffold `.env` copied verbatim into every newly
 * generated project (`monorepo.handler.ts::newMonorepo` — copies
 * `src/templates/backend/env/.env` to `<app>/backend/.env`).
 *
 * `backend/scripts/db/query.ts` (`resolveQueryCredentials`) reads
 * `DATABASE_QUERY_USER` / `DATABASE_QUERY_PASSWORD` and fails closed when
 * either is absent OR an empty string — there is no fallback to
 * `DATABASE_USER`, whose role is a Postgres superuser (a superuser SELECT
 * reaches the server's filesystem). So a generated project must inherit
 * both keys declared and EMPTY, plus the warning telling whoever
 * provisions the role that it must not be a superuser.
 *
 * Whitespace around `=` is tolerated on purpose: `loadEnvFile` trims both
 * key and value, and this very file already writes other keys as
 * `KEY = value`. What is NOT tolerated is a value — including an inline
 * `# comment`, which `loadEnvFile` turns into the literal value `"# x"`
 * (it trims the value BEFORE stripping ` #`, so on an otherwise-empty key
 * the comment survives as the user name).
 *
 * The warning is required ABOVE the keys rather than beside them for that
 * same reason. Content is read from disk, never re-typed here, mirroring
 * `shared-module-scaffold-i18n-embedded.test.ts`.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const ENV_TEMPLATE_PATH = join(TEST_DIR, '../../../src/templates/backend/env/.env');

/** Matches `KEY=`, `KEY =`, `KEY = ` and their CRLF variants — never a key carrying a value. */
const emptyDeclarationOf = (key: string): RegExp => new RegExp(`^${key}\\s*=\\s*$`);

describe('backend scaffold — .env declares empty DATABASE_QUERY_USER / DATABASE_QUERY_PASSWORD', () => {
  const lines = readFileSync(ENV_TEMPLATE_PATH, 'utf8').split('\n');

  function findKeyLineIndex(key: string): number {
    const declaration = emptyDeclarationOf(key);
    return lines.findIndex((line) => declaration.test(line.trim()));
  }

  it('declares "DATABASE_QUERY_USER" empty, on its own line and without an inline comment', () => {
    expect(
      findKeyLineIndex('DATABASE_QUERY_USER'),
      'no empty "DATABASE_QUERY_USER=" declaration found (missing, carries a value, or carries an inline comment)',
    ).to.be.at.least(0);
  });

  it('declares "DATABASE_QUERY_PASSWORD" empty, on its own line and without an inline comment', () => {
    expect(
      findKeyLineIndex('DATABASE_QUERY_PASSWORD'),
      'no empty "DATABASE_QUERY_PASSWORD=" declaration found (missing, carries a value, or carries an inline comment)',
    ).to.be.at.least(0);
  });

  it('warns above the two keys that the role must not be a superuser', () => {
    const userIndex = findKeyLineIndex('DATABASE_QUERY_USER');
    const passwordIndex = findKeyLineIndex('DATABASE_QUERY_PASSWORD');
    expect(userIndex, 'DATABASE_QUERY_USER declaration not found — cannot locate the comment above it').to.be.at.least(0);
    expect(passwordIndex, 'DATABASE_QUERY_PASSWORD declaration not found — cannot locate the comment above it').to.be.at.least(0);

    // Walk up from the first key, collecting `#` lines and stepping over blank
    // separators, until anything else (a key, or the top of the file) stops us.
    const commentLines: string[] = [];
    for (let cursor = Math.min(userIndex, passwordIndex) - 1; cursor >= 0; cursor -= 1) {
      const line = lines[cursor].trim();
      if (line.startsWith('#')) {
        commentLines.unshift(line);
        continue;
      }

      if (line === '') continue;
      break;
    }

    expect(commentLines, 'no "#" comment found above the credential keys').to.have.length.greaterThan(0);
    expect(
      commentLines.some((line) => /superuser|superusuario/i.test(line)),
      'the comment above the credential keys does not warn against a superuser role',
    ).to.be.true;
  });
});
