/**
 * Cross-side contract: backend impersonation error classes ↔ frontend i18n catalog.
 *
 * Runner: `node --import tsx --test "scripts/contracts/**\/*.test.ts"` (pnpm test:contracts).
 *
 * Why this exists: each of the eight `Impersonation*Error` classes under
 * `backend/src/@app/o-auth/flows/domain/errors/impersonation-*.error.ts` throws a body carrying
 * `translation: 'navigation.Impersonation.Errors.<Name>'`. The matching eight keys live in
 * `frontend/public/i18n/navigation/{en,es}.json` under `Impersonation.Errors`. Both sides are
 * currently pinned only by literal strings in their OWN tests: the backend's
 * `impersonation.errors.spec.ts` asserts each class's `translation` equals a literal (still
 * green if that literal has a typo), and the frontend's `apollo.factory.spec.ts` asserts the
 * catalog resolves its eight keys (validates the catalog, not the thrower). A typo on the
 * backend side would reach the user as a raw i18n key with no test failing anywhere — the exact
 * failure class a user reported live (`toast.error(undefined)` from the same root cause).
 *
 * This test reads BOTH sides from disk — no NestJS import, a focused regex over the source text
 * is enough and keeps this test framework-free — and asserts they name the exact same eight
 * keys, in both directions: every thrown key must resolve in the catalog, and every catalog key
 * under `Impersonation.Errors` must be thrown by some class (a key that stops being used is dead
 * copy, not just an unused-but-harmless entry).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ERRORS_DIR = path.join(REPO_ROOT, 'backend/src/@app/o-auth/flows/domain/errors');
const NAV_EN_PATH = path.join(REPO_ROOT, 'frontend/public/i18n/navigation/en.json');
const NAV_ES_PATH = path.join(REPO_ROOT, 'frontend/public/i18n/navigation/es.json');

const SCOPE_PREFIX = 'navigation.';
const TRANSLATION_RE = /translation:\s*'([^']+)'/;

interface BackendKey {
  file: string;
  key: string;
}

/**
 * Every `translation:` string literal declared by an `impersonation-*.error.ts` class file.
 * Matches by filename convention (`impersonation-<name>.error.ts`) so it picks up neither the
 * sibling `impersonation.errors.spec.ts` (no hyphen after `impersonation`) nor the barrel
 * `index.ts`, and would automatically pick up a further class if one is added.
 */
function extractBackendTranslationKeys(): BackendKey[] {
  const files = fs
    .readdirSync(ERRORS_DIR)
    .filter((name) => /^impersonation-.+\.error\.ts$/.test(name))
    .sort();

  return files.map((file) => {
    const content = fs.readFileSync(path.join(ERRORS_DIR, file), 'utf8');
    const match = content.match(TRANSLATION_RE);
    assert.ok(match, `${file}: no \`translation:\` literal found — expected one per error class`);
    return { file, key: match[1] };
  });
}

/** Resolves a dotted path inside a parsed JSON catalog, after stripping the `navigation.` scope prefix. */
function resolveCatalogPath(catalog: unknown, key: string): unknown {
  assert.ok(key.startsWith(SCOPE_PREFIX), `key "${key}" is not scoped under "${SCOPE_PREFIX}"`);
  const segments = key.slice(SCOPE_PREFIX.length).split('.');
  let node: unknown = catalog;
  for (const segment of segments) {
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

function impersonationErrorsNode(catalog: Record<string, unknown>): Record<string, unknown> {
  const impersonation = catalog.Impersonation as Record<string, unknown> | undefined;
  return (impersonation?.Errors as Record<string, unknown> | undefined) ?? {};
}

describe('impersonation error translations — backend ↔ frontend i18n contract', () => {
  const backendKeys = extractBackendTranslationKeys();
  const en = loadCatalog(NAV_EN_PATH);
  const es = loadCatalog(NAV_ES_PATH);
  const thrownNames = new Set(backendKeys.map(({ key }) => key.slice(`${SCOPE_PREFIX}Impersonation.Errors.`.length)));

  it('extracts exactly eight translation keys from the backend error classes', () => {
    assert.equal(
      backendKeys.length,
      8,
      `expected 8 impersonation error classes, found ${backendKeys.length}: ${backendKeys.map((k) => k.file).join(', ')}`,
    );
  });

  it('every backend translation key resolves to a string in navigation/en.json', () => {
    for (const { file, key } of backendKeys) {
      const resolved = resolveCatalogPath(en, key);
      assert.equal(
        typeof resolved,
        'string',
        `${file}: translation "${key}" does not resolve in frontend/public/i18n/navigation/en.json`,
      );
    }
  });

  it('every backend translation key resolves to a string in navigation/es.json', () => {
    for (const { file, key } of backendKeys) {
      const resolved = resolveCatalogPath(es, key);
      assert.equal(
        typeof resolved,
        'string',
        `${file}: translation "${key}" does not resolve in frontend/public/i18n/navigation/es.json`,
      );
    }
  });

  it("navigation/en.json's Impersonation.Errors node has exactly eight keys", () => {
    const names = Object.keys(impersonationErrorsNode(en));
    assert.equal(names.length, 8, `expected 8 keys under Impersonation.Errors in en.json, found ${names.length}: ${names.join(', ')}`);
  });

  it("navigation/es.json's Impersonation.Errors node has exactly eight keys", () => {
    const names = Object.keys(impersonationErrorsNode(es));
    assert.equal(names.length, 8, `expected 8 keys under Impersonation.Errors in es.json, found ${names.length}: ${names.join(', ')}`);
  });

  it('every en.json Impersonation.Errors key is thrown by some backend error class (no dead copy)', () => {
    for (const name of Object.keys(impersonationErrorsNode(en))) {
      assert.ok(thrownNames.has(name), `navigation/en.json Impersonation.Errors.${name} is not thrown by any backend error class`);
    }
  });

  it('every es.json Impersonation.Errors key is thrown by some backend error class (no dead copy)', () => {
    for (const name of Object.keys(impersonationErrorsNode(es))) {
      assert.ok(thrownNames.has(name), `navigation/es.json Impersonation.Errors.${name} is not thrown by any backend error class`);
    }
  });
});
