/**
 * Cross-side contract: the `iam.error.*` keys the backend sends from the account self-service
 * operations ↔ the frontend IAM catalog (change `add-iam-account-self-service-profile`).
 *
 * Runner: `node --import tsx --test "scripts/contracts/**\/*.test.ts"` (pnpm test:contracts).
 *
 * Why this exists: the backend throws a body carrying `translation: 'iam.error.<name>'` and
 * `params`; the SPA's Apollo error link resolves that key against the `iam` scope and interpolates
 * the params. A key missing in `frontend/public/i18n/iam/<lang>.json` reaches the user as a raw key,
 * and a placeholder spelled `{mimetype}` where Transloco expects `{{ mimetype }}` reaches them with a
 * hole in the sentence. Each side's own suite is self-confirming, so neither notices.
 *
 * Reads the four catalogs and the backend source from disk (no NestJS import) and asserts, for every
 * key: it resolves in both frontend locales and both backend locales, a backend source file really
 * throws it (a key nobody throws is dead copy), and the placeholders of the backend text appear,
 * with the same names, in each frontend text.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const BACKEND_IAM_SRC = path.join(REPO_ROOT, 'backend/src/@app/iam');
const LOCALES = ['en', 'es'] as const;

/** Every `iam.error.*` key the backend sends from the self-service operations (design D3, D5, D6). */
const SELF_SERVICE_ERROR_KEYS = [
  'wrongCurrentPassword',
  'avatarMalformed',
  'avatarInvalidType',
  'avatarContentMismatch',
  'avatarTooLarge',
  'uniqueEmail',
  'uniqueUsername',
  'invalidPasswordResetToken',
  'twoFactorUnavailable',
  'twoFactorAlreadyEnabled',
  'twoFactorNotEnrolled',
  'twoFactorNotEnabled',
  'twoFactorRequired',
  'invalidTwoFactorCode',
  'twoFactorLocked',
] as const;

type Catalog = Record<string, unknown>;

function loadCatalog(relativePath: string): Catalog {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8'));
}

function errorText(catalog: Catalog, name: string): string | undefined {
  const errors = catalog.error as Record<string, unknown> | undefined;
  const text = errors?.[name];
  return typeof text === 'string' ? text : undefined;
}

function listSourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(fullPath);
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') ? [fullPath] : [];
  });
}

/** Backend placeholders use `{name}`; Transloco uses `{{ name }}`. */
function placeholders(text: string, syntax: 'backend' | 'frontend'): string[] {
  const pattern = syntax === 'backend' ? /\{(\w+)\}/g : /\{\{\s*(\w+)\s*\}\}/g;
  return [...text.matchAll(pattern)].map((match) => match[1]).sort();
}

const backendSources = listSourceFiles(BACKEND_IAM_SRC).map((file) => fs.readFileSync(file, 'utf8'));

describe('iam self-service errors ↔ catalogs', () => {
  for (const name of SELF_SERVICE_ERROR_KEYS) {
    describe(`iam.error.${name}`, () => {
      it('is thrown by a backend source file', () => {
        const literal = `'iam.error.${name}'`;
        assert.ok(
          backendSources.some((source) => source.includes(literal)),
          `no non-spec file under backend/src/@app/iam names ${literal}`,
        );
      });

      for (const locale of LOCALES) {
        const backendText = errorText(loadCatalog(`backend/src/i18n/${locale}/iam.json`), name);
        const frontendText = errorText(loadCatalog(`frontend/public/i18n/iam/${locale}.json`), name);

        it(`resolves in the backend catalog (${locale})`, () => {
          assert.ok(backendText, `backend/src/i18n/${locale}/iam.json has no error.${name}`);
        });

        it(`resolves in the frontend catalog (${locale})`, () => {
          assert.ok(frontendText, `frontend/public/i18n/iam/${locale}.json has no error.${name}`);
        });

        it(`interpolates the same params as the backend text (${locale})`, () => {
          assert.ok(backendText && frontendText, 'both texts must exist');
          assert.deepEqual(
            placeholders(frontendText, 'frontend'),
            placeholders(backendText, 'backend'),
            `error.${name} (${locale}): frontend placeholders must be {{ name }} for each backend {name}`,
          );
        });
      }
    });
  }
});
