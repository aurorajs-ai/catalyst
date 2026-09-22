import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Crypt } from '../../../domain/shared/crypt.js';
import { EncryptedTypeHandler } from './encrypted.type-handler.js';

describe('EncryptedTypeHandler', () => {
  describe('validate', () => {
    it('accepts a string', () => {
      expect(() => EncryptedTypeHandler.validate!('a-plaintext-value')).not.toThrow();
    });

    it('throws on non-string', () => {
      expect(() => EncryptedTypeHandler.validate!(12345)).toThrow(/expected string/);
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => EncryptedTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => EncryptedTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('throws on null/undefined when not nullable', () => {
      expect(() => EncryptedTypeHandler.validate!(null)).toThrow(/expected string/);
    });

    it('throws when maxLength is exceeded — the check applies to the PLAINTEXT', () => {
      expect(() =>
        EncryptedTypeHandler.validate!('a'.repeat(201), { maxLength: 200 }),
      ).toThrow(/max length is 200/);
    });

    it('does not enforce an implicit minLength floor', () => {
      expect(() => EncryptedTypeHandler.validate!('ab')).not.toThrow();
    });

    it('honors an optional rules.minLength when provided', () => {
      expect(() =>
        EncryptedTypeHandler.validate!('ab', { rules: { minLength: 4 } }),
      ).toThrow(/min length is 4/);
    });
  });

  describe('sanitize', () => {
    let tmpKeysDir: string;
    let previousPublicKeyPath: string | undefined;
    let previousPrivateKeyPath: string | undefined;

    beforeAll(() => {
      previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
      previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

      tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-encrypted-handler-keys-'));
      const { publicKey, privateKey } = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      });

      const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
      const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
      writeFileSync(publicKeyPath, publicKey);
      writeFileSync(privateKeyPath, privateKey);

      process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;
      process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    });

    afterAll(() => {
      if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
      else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;

      if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
      else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;

      rmSync(tmpKeysDir, { recursive: true, force: true });
    });

    it('replaces a string with a value that differs and decrypts back to the original', () => {
      const plaintext = 'mailbox-password-123';
      const sanitized = EncryptedTypeHandler.sanitize!(plaintext) as string;

      expect(sanitized).not.toBe(plaintext);
      expect(Crypt.decryptWithAuroraPrivateKey(sanitized)).toBe(plaintext);
    });

    it('encrypts the same plaintext differently on two calls (non-deterministic)', () => {
      const plaintext = 'same-plaintext';
      const first = EncryptedTypeHandler.sanitize!(plaintext);
      const second = EncryptedTypeHandler.sanitize!(plaintext);

      expect(first).not.toBe(second);
    });

    it('leaves null untouched', () => {
      expect(EncryptedTypeHandler.sanitize!(null)).toBeNull();
    });

    it('leaves undefined untouched', () => {
      expect(EncryptedTypeHandler.sanitize!(undefined)).toBeUndefined();
    });
  });

  describe('format', () => {
    it('returns undefined for a string input', () => {
      expect(EncryptedTypeHandler.format!('ciphertext-looking-value')).toBeUndefined();
    });

    it('returns undefined for null', () => {
      expect(EncryptedTypeHandler.format!(null)).toBeUndefined();
    });

    it('returns undefined for undefined', () => {
      expect(EncryptedTypeHandler.format!(undefined)).toBeUndefined();
    });
  });
});
