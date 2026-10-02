// Wrap `node:crypto` so `timingSafeEqual` is a spy-able vi.fn that still
// calls through to the real constant-time comparison. Its own property on the
// native module is non-configurable, so `vi.spyOn` cannot be used directly.
vi.mock('node:crypto', async () => {
  const actual = await vi.importActual<typeof import('node:crypto')>('node:crypto');
  return {
    ...actual,
    timingSafeEqual: vi.fn(actual.timingSafeEqual),
  };
});

import * as crypto from 'node:crypto';

import { STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION } from '@app/storage-account/shared-access-signature/index.js';
import {
  storageAccountCanonicalizePrivatePath,
  storageAccountSignPrivateUrl,
  storageAccountVerifyPrivateUrlSignature,
} from '@app/storage-account/shared/index.js';

const SIGNING_SECRET_ENV_KEY = 'STORAGE_ACCOUNT_SIGNING_SECRET';

describe('storage-account private URL signature functions', () => {
  const originalSecret = process.env[SIGNING_SECRET_ENV_KEY];

  beforeEach(() => {
    vi.clearAllMocks();
    process.env[SIGNING_SECRET_ENV_KEY] = 'unit-test-signing-secret';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalSecret === undefined) {
      delete process.env[SIGNING_SECRET_ENV_KEY];
    } else {
      process.env[SIGNING_SECRET_ENV_KEY] = originalSecret;
    }
  });

  describe('storageAccountCanonicalizePrivatePath (shared traversal defense)', () => {
    it('collapses redundant separators and dot segments', () => {
      expect(storageAccountCanonicalizePrivatePath('documents//invoices/./2026/file.pdf')).toBe(
        'documents/invoices/2026/file.pdf',
      );
    });

    it('rejects a parent-directory traversal segment', () => {
      expect(() => storageAccountCanonicalizePrivatePath('documents/../../etc/passwd')).toThrow();
    });

    it('rejects an embedded absolute path', () => {
      expect(() => storageAccountCanonicalizePrivatePath('/etc/passwd')).toThrow();
    });

    it('rejects a backslash-based traversal attempt', () => {
      expect(() => storageAccountCanonicalizePrivatePath('documents\\..\\..\\secret')).toThrow();
    });

    it('rejects a null byte', () => {
      expect(() => storageAccountCanonicalizePrivatePath('documents/file\0.pdf')).toThrow();
    });
  });

  describe('sign / verify round-trip', () => {
    it('produces a signature that verifies against the same path and exp', () => {
      const relativePath = 'documents/invoices/inv-1.pdf';

      const { exp, sig } = storageAccountSignPrivateUrl(
        relativePath,
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      expect(typeof sig).toBe('string');
      expect(sig).toMatch(/^[0-9a-f]+$/);
      expect(exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
      expect(storageAccountVerifyPrivateUrlSignature(relativePath, exp, sig)).toBe(true);
    });

    it('rejects a tampered signature', () => {
      const relativePath = 'documents/invoices/inv-1.pdf';
      const { exp, sig } = storageAccountSignPrivateUrl(
        relativePath,
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      // Flip the last hex digit while keeping the same length.
      const lastChar = sig.at(-1) === '0' ? '1' : '0';
      const tamperedSig = sig.slice(0, -1) + lastChar;

      expect(storageAccountVerifyPrivateUrlSignature(relativePath, exp, tamperedSig)).toBe(false);
    });

    it('rejects a signature bound to a different path', () => {
      const { exp, sig } = storageAccountSignPrivateUrl(
        'documents/invoices/inv-1.pdf',
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      expect(
        storageAccountVerifyPrivateUrlSignature('documents/invoices/inv-2.pdf', exp, sig),
      ).toBe(false);
    });

    it('rejects an expired signature (exp in the past)', () => {
      const relativePath = 'documents/invoices/inv-1.pdf';
      // Sign with a negative expiration so exp lands in the past.
      const { exp, sig } = storageAccountSignPrivateUrl(
        relativePath,
        -STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_SECONDS,
      );

      expect(exp).toBeLessThanOrEqual(Math.floor(Date.now() / 1000));
      expect(storageAccountVerifyPrivateUrlSignature(relativePath, exp, sig)).toBe(false);
    });

    it('rejects a signature of a different length without throwing', () => {
      const relativePath = 'documents/invoices/inv-1.pdf';
      const { exp } = storageAccountSignPrivateUrl(
        relativePath,
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      expect(storageAccountVerifyPrivateUrlSignature(relativePath, exp, 'deadbeef')).toBe(false);
    });

    it('compares signatures in constant time via crypto.timingSafeEqual', () => {
      const relativePath = 'documents/invoices/inv-1.pdf';
      const { exp, sig } = storageAccountSignPrivateUrl(
        relativePath,
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      const result = storageAccountVerifyPrivateUrlSignature(relativePath, exp, sig);

      expect(result).toBe(true);
      expect(crypto.timingSafeEqual).toHaveBeenCalledTimes(1);
    });

    it('breaks the signature when the path is a traversal attempt (canonicalization throws on verify)', () => {
      const { exp, sig } = storageAccountSignPrivateUrl(
        'documents/invoices/inv-1.pdf',
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      expect(() =>
        storageAccountVerifyPrivateUrlSignature('documents/../../etc/passwd', exp, sig),
      ).toThrow();
    });
  });

  describe('fail-closed secret handling', () => {
    it('throws when the signing secret is missing on sign', () => {
      delete process.env[SIGNING_SECRET_ENV_KEY];

      expect(() =>
        storageAccountSignPrivateUrl(
          'documents/inv-1.pdf',
          STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
        ),
      ).toThrow();
    });

    it('throws when the signing secret is empty on sign', () => {
      process.env[SIGNING_SECRET_ENV_KEY] = '';

      expect(() =>
        storageAccountSignPrivateUrl(
          'documents/inv-1.pdf',
          STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
        ),
      ).toThrow();
    });

    it('throws when the signing secret is missing on verify (never silently passes)', () => {
      const relativePath = 'documents/inv-1.pdf';
      const { exp, sig } = storageAccountSignPrivateUrl(
        relativePath,
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      delete process.env[SIGNING_SECRET_ENV_KEY];

      expect(() => storageAccountVerifyPrivateUrlSignature(relativePath, exp, sig)).toThrow();
    });
  });

  describe('STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION windows', () => {
    it('carries millisecond values', () => {
      expect(STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_SECONDS).toBe(10 * 1000);
      expect(STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.THIRTY_SECONDS).toBe(30 * 1000);
      expect(STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES).toBe(10 * 60 * 1000);
      expect(STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.THREE_DAYS).toBe(
        3 * 24 * 60 * 60 * 1000,
      );
    });
  });
});
