// TDD — RED phase for generateApplicationSecret
// Tests written BEFORE the implementation exists.

import { generateApplicationSecret } from './generate-application-secret';

describe('generateApplicationSecret', () => {
  it('should return a non-empty string', () => {
    const secret = generateApplicationSecret();
    expect(typeof secret).toBe('string');
    expect(secret.length).toBeGreaterThan(0);
  });

  it('should return a string of at least 32 characters for cryptographic strength', () => {
    const secret = generateApplicationSecret();
    expect(secret.length).toBeGreaterThanOrEqual(32);
  });

  it('should return different secrets on successive calls (non-deterministic without seed)', () => {
    const secret1 = generateApplicationSecret();
    const secret2 = generateApplicationSecret();
    expect(secret1).not.toBe(secret2);
  });

  it('should return only hex characters (0-9, a-f)', () => {
    const secret = generateApplicationSecret();
    expect(secret).toMatch(/^[0-9a-f]+$/);
  });

  it('should return exactly 64 characters (32 bytes hex-encoded)', () => {
    const secret = generateApplicationSecret();
    expect(secret).toHaveLength(64);
  });
});
