import { createHash } from 'node:crypto';
import {
  iamGenerateRecoveryCodes,
  iamHashRecoveryCode,
  iamNormalizeRecoveryCode,
  iamRecoveryDigestIndex,
} from './iam-two-factor-recovery-code.function.js';

describe('iamGenerateRecoveryCodes', () => {
  it('returns ten distinct codes of 16 base32 characters in four dash-separated groups', () => {
    const codes = iamGenerateRecoveryCodes();

    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/);
  });

  it('differs between calls', () => {
    expect(iamGenerateRecoveryCodes()).not.toEqual(iamGenerateRecoveryCodes());
  });
});

describe('iamNormalizeRecoveryCode', () => {
  it('upper-cases and strips spaces and dashes', () => {
    expect(iamNormalizeRecoveryCode(' abcd-efgh ijkl-mnop ')).toBe('ABCDEFGHIJKLMNOP');
  });
});

describe('iamHashRecoveryCode', () => {
  it('is the SHA-256 hex of the NORMALIZED code, so every typing of one code hashes alike', () => {
    const digest = createHash('sha256').update('ABCDEFGHIJKLMNOP').digest('hex');

    expect(iamHashRecoveryCode('ABCD-EFGH-IJKL-MNOP')).toBe(digest);
    expect(iamHashRecoveryCode('abcd efgh ijkl mnop')).toBe(digest);
    expect(iamHashRecoveryCode('ABCD-EFGH-IJKL-MNOQ')).not.toBe(digest);
  });
});

describe('iamRecoveryDigestIndex', () => {
  const digests = ['a'.repeat(64), 'b'.repeat(64), 'c'.repeat(64)];

  it('returns the position of the digest', () => {
    expect(iamRecoveryDigestIndex(digests, 'b'.repeat(64))).toBe(1);
  });

  it('returns -1 when the digest is not stored', () => {
    expect(iamRecoveryDigestIndex(digests, 'd'.repeat(64))).toBe(-1);
    expect(iamRecoveryDigestIndex([], 'a'.repeat(64))).toBe(-1);
  });
});
