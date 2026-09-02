/**
 * Cross-side contract: the masked-property query guard's error translation key ↔ the frontend
 * i18n catalog (guard-masked-properties-in-query-dsl, `masked-property-query-guard` spec,
 * requirement "A rejection reaches the caller as a translated, non-generic error", scenario "The
 * error key exists in every shipped locale").
 *
 * Runner: `node --import tsx --test "scripts/contracts/**\/*.test.ts"` (pnpm test:contracts).
 *
 * Why this exists: `MaskedPropertyQueryError` throws a body carrying `translation:
 * 'Errors.MaskedPropertyNotQueryable'` (root scope, unlike the `navigation.`-scoped impersonation
 * errors this test file's structure is copied from — see `impersonation-i18n.test.ts`). Nothing
 * inside either side's own test runner can catch a typo honestly: the backend's own
 * `masked-property-query.error.spec.ts` asserts the class throws the literal ITS OWN test wrote,
 * and no frontend spec reads the backend source at all. This test reads BOTH sides from disk —
 * no NestJS import, a focused regex over the source text — and demands the key resolves in EVERY
 * shipped locale bundle (today: `en`, `es`), not just one.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ERROR_FILE = path.join(
  REPO_ROOT,
  'packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.error.ts',
);
const LOCALE_FILES: Record<string, string> = {
  en: path.join(REPO_ROOT, 'frontend/public/i18n/en.json'),
  es: path.join(REPO_ROOT, 'frontend/public/i18n/es.json'),
};

const TRANSLATION_RE = /translation:\s*'([^']+)'/;

function extractBackendTranslationKey(): string {
  const content = fs.readFileSync(ERROR_FILE, 'utf8');
  const match = content.match(TRANSLATION_RE);
  assert.ok(
    match,
    `${path.relative(REPO_ROOT, ERROR_FILE)}: no \`translation:\` literal found in ` +
      'MaskedPropertyQueryError',
  );
  return match[1];
}

/** Resolves a dotted path (root-scoped — no `navigation.`-style prefix to strip) inside a catalog. */
function resolveCatalogPath(catalog: unknown, key: string): unknown {
  let node: unknown = catalog;
  for (const segment of key.split('.')) {
    if (node == null || typeof node !== 'object' || !(segment in (node as Record<string, unknown>))) {
      return undefined;
    }
    node = (node as Record<string, unknown>)[segment];
  }
  return node;
}

function loadCatalog(file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

describe('masked-property query guard — error translation key ↔ frontend i18n contract', () => {
  const key = extractBackendTranslationKey();

  it('MaskedPropertyQueryError names exactly the expected key', () => {
    assert.equal(key, 'Errors.MaskedPropertyNotQueryable');
  });

  for (const [locale, file] of Object.entries(LOCALE_FILES)) {
    it(`the key resolves to a non-empty string in the "${locale}" shipped locale bundle`, () => {
      const catalog = loadCatalog(file);
      const resolved = resolveCatalogPath(catalog, key);

      assert.equal(
        typeof resolved,
        'string',
        `"${key}" does not resolve to a string in ${path.relative(REPO_ROOT, file)}`,
      );
      assert.ok(
        (resolved as string).length > 0,
        `"${key}" resolves to an empty string in ${path.relative(REPO_ROOT, file)}`,
      );
    });
  }
});
