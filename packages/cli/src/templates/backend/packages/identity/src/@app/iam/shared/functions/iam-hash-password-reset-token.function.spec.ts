import { iamHashPasswordResetToken } from './iam-hash-password-reset-token.function.js';

describe('iamHashPasswordResetToken', () => {
  it('returns the lowercase hex SHA-256 of the token (NIST vector for "abc")', () => {
    expect(iamHashPasswordResetToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('is always 64 lowercase hex characters, so it fits rememberToken (maxLength 255)', () => {
    expect(iamHashPasswordResetToken('a-43-char-base64url-token_-0123456789ABCDEFG')).toMatch(
      /^[0-9a-f]{64}$/,
    );
  });

  it('differs from the token, is deterministic and distinguishes tokens', () => {
    expect(iamHashPasswordResetToken('t1')).not.toBe('t1');
    expect(iamHashPasswordResetToken('t1')).toBe(iamHashPasswordResetToken('t1'));
    expect(iamHashPasswordResetToken('t1')).not.toBe(iamHashPasswordResetToken('t2'));
  });
});
