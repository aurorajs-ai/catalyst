import { SecretTypeHandler } from './secret.type-handler.js';

describe('SecretTypeHandler', () => {
  describe('validate', () => {
    it('accepts a string', () => {
      expect(() => SecretTypeHandler.validate!('JBSWY3DPEHPK3PXP')).not.toThrow();
    });

    it('throws on non-string', () => {
      expect(() => SecretTypeHandler.validate!(12345)).toThrow(/expected string/);
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => SecretTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => SecretTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('throws on null/undefined when not nullable', () => {
      expect(() => SecretTypeHandler.validate!(null)).toThrow(/expected string/);
    });

    it('throws when maxLength is exceeded', () => {
      expect(() => SecretTypeHandler.validate!('a'.repeat(300), { maxLength: 255 })).toThrow(
        /max length is 255/,
      );
    });

    it('does not enforce an implicit minLength floor (unlike password)', () => {
      expect(() => SecretTypeHandler.validate!('ab')).not.toThrow();
    });

    it('honors an optional rules.minLength when provided', () => {
      expect(() =>
        SecretTypeHandler.validate!('ab', { rules: { minLength: 4 } }),
      ).toThrow(/min length is 4/);
    });
  });

  describe('sanitize', () => {
    it('defines no sanitize transform — value persists verbatim', () => {
      expect(SecretTypeHandler.sanitize).toBeUndefined();
    });
  });

  describe('format', () => {
    it('returns undefined for a string input', () => {
      expect(SecretTypeHandler.format!('JBSWY3DPEHPK3PXP')).toBeUndefined();
    });

    it('returns undefined for null', () => {
      expect(SecretTypeHandler.format!(null)).toBeUndefined();
    });

    it('returns undefined for undefined', () => {
      expect(SecretTypeHandler.format!(undefined)).toBeUndefined();
    });
  });
});
