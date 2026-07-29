/**
 * Regression coverage for two packager fixes that operate on the emitted `.husky/pre-commit` and
 * generated-catalog files (`cleanPreCommitHook()` / `normalizeGeneratedTimestamps()` in
 * `monorepo.mjs`). Both functions read/write a hardcoded `${PUBLISH}` path rather than a
 * parameterized directory, so — unlike `editPackageJson`/`editPnpmWorkspace` — they cannot be
 * driven in isolation via `emitTemplate()`. This inspects the real, committed template mirror
 * instead, the same pattern `monorepo-script-paths.test.mjs` already uses.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATE_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'monorepo');
const SENTINEL_TIMESTAMP = '1970-01-01T00:00:00.000Z';

describe('the emitted .husky/pre-commit', () => {
  const content = fs.readFileSync(path.join(TEMPLATE_DIR, '.husky', 'pre-commit'), 'utf8');

  it('carries no reference to the harness-rules scripts a scaffolded app does not ship', () => {
    assert.doesNotMatch(content, /hr:generate/);
    assert.doesNotMatch(content, /hr:validate/);
    assert.doesNotMatch(content, /hr:lint-barrels/);
  });

  it('keeps the business-rules catalog block, which a scaffolded app CAN run', () => {
    assert.match(content, /run_catalog 'business-rules'/);
    assert.match(content, /br:generate/);
    assert.match(content, /br:validate/);
  });
});

describe('the emitted generated-catalog artifacts', () => {
  it('normalizes cliter/business-rules-index.json\'s generatedAt to a fixed sentinel', () => {
    const index = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'cliter', 'business-rules-index.json'), 'utf8'),
    );

    assert.equal(index.generatedAt, SENTINEL_TIMESTAMP);
  });

  it('normalizes the business-rules and harness-rules INDEX.md "- Generado:" line', () => {
    for (const relativePath of ['business-rules', 'harness-rules']) {
      const content = fs.readFileSync(
        path.join(TEMPLATE_DIR, 'docs', relativePath, 'INDEX.md'),
        'utf8',
      );

      assert.match(content, new RegExp(`- Generado: \`${SENTINEL_TIMESTAMP}\``));
    }
  });
});
