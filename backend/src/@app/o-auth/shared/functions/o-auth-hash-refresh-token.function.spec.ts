import { oAuthHashRefreshToken } from './o-auth-hash-refresh-token.function.js';

describe('oAuthHashRefreshToken', () => {
  it('returns the lowercase hex SHA-256 digest (known vector)', () => {
    expect(oAuthHashRefreshToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('is 64 characters long and deterministic', () => {
    const first = oAuthHashRefreshToken('some-opaque-refresh-token');

    expect(first).toHaveLength(64);
    expect(oAuthHashRefreshToken('some-opaque-refresh-token')).toBe(first);
  });

  it('gives different digests for different tokens', () => {
    expect(oAuthHashRefreshToken('token-a')).not.toBe(oAuthHashRefreshToken('token-b'));
  });
});
