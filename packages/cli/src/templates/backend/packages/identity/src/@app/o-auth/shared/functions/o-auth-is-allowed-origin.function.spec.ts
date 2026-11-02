import { oAuthIsAllowedOrigin } from './o-auth-is-allowed-origin.function.js';

const OWN_ORIGIN = 'https://api.example.com';

describe('oAuthIsAllowedOrigin', () => {
  it('allows an origin that exactly matches one entry of the allowlist', () => {
    expect(
      oAuthIsAllowedOrigin(
        'https://app.example.com',
        'https://admin.example.com, https://app.example.com',
        OWN_ORIGIN,
      ),
    ).toBe(true);
  });

  it('rejects an origin that is not in the allowlist', () => {
    expect(
      oAuthIsAllowedOrigin('https://evil.example', 'https://app.example.com', OWN_ORIGIN),
    ).toBe(false);
  });

  it('does not match by prefix or by substring', () => {
    expect(
      oAuthIsAllowedOrigin(
        'https://app.example.com.evil.example',
        'https://app.example.com',
        OWN_ORIGIN,
      ),
    ).toBe(false);
  });

  it('does not allow the own origin when an allowlist is set and omits it', () => {
    expect(oAuthIsAllowedOrigin(OWN_ORIGIN, 'https://app.example.com', OWN_ORIGIN)).toBe(false);
  });

  it('falls back to the own origin only when the allowlist is unset', () => {
    expect(oAuthIsAllowedOrigin(OWN_ORIGIN, undefined, OWN_ORIGIN)).toBe(true);
    expect(oAuthIsAllowedOrigin('https://evil.example', undefined, OWN_ORIGIN)).toBe(false);
  });

  it('treats an empty allowlist as unset', () => {
    expect(oAuthIsAllowedOrigin(OWN_ORIGIN, '', OWN_ORIGIN)).toBe(true);
  });

  it('rejects an absent or empty origin whatever the allowlist', () => {
    expect(oAuthIsAllowedOrigin(undefined, 'https://app.example.com', OWN_ORIGIN)).toBe(false);
    expect(oAuthIsAllowedOrigin(undefined, undefined, OWN_ORIGIN)).toBe(false);
    expect(oAuthIsAllowedOrigin('', undefined, OWN_ORIGIN)).toBe(false);
  });
});
