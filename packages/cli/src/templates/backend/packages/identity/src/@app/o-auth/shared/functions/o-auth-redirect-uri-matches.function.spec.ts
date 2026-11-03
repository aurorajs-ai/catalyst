import {
  oAuthRedirectOriginMatches,
  oAuthRedirectUriMatches,
} from './o-auth-redirect-uri-matches.function.js';

describe('oAuthRedirectUriMatches', () => {
  describe('exact match', () => {
    it.each([
      ['https://app.example.com/callback', 'https://app.example.com/callback'],
      ['http://localhost:4200/auth/callback', 'http://localhost:4200/auth/callback'],
      ['https://app.example.com/callback?x=1', 'https://app.example.com/callback?x=1'],
    ])('accepts %s presented as %s', (registered, presented) => {
      expect(oAuthRedirectUriMatches(registered, presented)).toBe(true);
    });

    it.each([
      ['https://app.example.com/callback', 'https://app.example.com/callback/'],
      ['https://app.example.com/callback', 'https://app.example.com/other'],
      ['https://app.example.com/callback', 'https://app.example.com:8443/callback'],
      ['https://app.example.com/callback', 'https://evil.example.com/callback'],
    ])('rejects %s presented as %s', (registered, presented) => {
      expect(oAuthRedirectUriMatches(registered, presented)).toBe(false);
    });
  });

  describe('loopback port rule (RFC 8252 §7.3)', () => {
    it.each([
      ['http://localhost:4200/auth/callback', 'http://localhost:4213/auth/callback'],
      ['http://localhost:4200/auth/callback', 'http://localhost/auth/callback'],
      ['http://localhost/auth/callback', 'http://localhost:4213/auth/callback'],
      ['http://127.0.0.1:4200/auth/callback', 'http://127.0.0.1:4213/auth/callback'],
      ['http://[::1]:4200/auth/callback', 'http://[::1]:4213/auth/callback'],
      ['http://localhost:4200/cb?tenant=a', 'http://localhost:4213/cb?tenant=a'],
    ])('ignores only the port: %s accepts %s', (registered, presented) => {
      expect(oAuthRedirectUriMatches(registered, presented)).toBe(true);
    });

    it.each([
      // scheme
      ['http://localhost:4200/auth/callback', 'https://localhost:4213/auth/callback'],
      // host
      ['http://localhost:4200/auth/callback', 'http://127.0.0.1:4213/auth/callback'],
      ['http://localhost:4200/auth/callback', 'http://evil.example.com:4213/auth/callback'],
      ['http://127.0.0.1:4200/auth/callback', 'http://localhost:4200/auth/callback'],
      // path and query
      ['http://localhost:4200/auth/callback', 'http://localhost:4213/other'],
      ['http://localhost:4200/auth/callback', 'http://localhost:4213/auth/callback/'],
      ['http://localhost:4200/auth/callback', 'http://localhost:4213/auth/callback?x=1'],
      ['http://localhost:4200/cb?tenant=a', 'http://localhost:4213/cb?tenant=b'],
      // userinfo cannot smuggle another host
      [
        'http://localhost:4200/auth/callback',
        'http://localhost:4213@evil.example.com/auth/callback',
      ],
    ])('still rejects: %s vs %s', (registered, presented) => {
      expect(oAuthRedirectUriMatches(registered, presented)).toBe(false);
    });

    it('never relaxes the port of an https loopback registration', () => {
      expect(
        oAuthRedirectUriMatches('https://localhost:4200/cb', 'https://localhost:4213/cb'),
      ).toBe(false);
    });

    it('never relaxes the port of a non-loopback http registration', () => {
      expect(
        oAuthRedirectUriMatches('http://app.example.com:4200/cb', 'http://app.example.com:4213/cb'),
      ).toBe(false);
    });
  });

  describe('malformed input', () => {
    it('rejects a presented value that is not a URL', () => {
      expect(oAuthRedirectUriMatches('http://localhost:4200/cb', 'not a url')).toBe(false);
    });

    it('rejects a registered value that is not a URL', () => {
      expect(oAuthRedirectUriMatches('/callback', 'http://localhost:4200/callback')).toBe(false);
    });
  });
});

describe('oAuthRedirectOriginMatches', () => {
  it('accepts the same origin on any path', () => {
    expect(
      oAuthRedirectOriginMatches(
        'https://app.example.com/callback',
        'https://app.example.com/signed-out',
      ),
    ).toBe(true);
  });

  it('rejects another origin', () => {
    expect(
      oAuthRedirectOriginMatches('https://app.example.com/callback', 'https://evil.example.com/x'),
    ).toBe(false);
    expect(
      oAuthRedirectOriginMatches(
        'https://app.example.com/callback',
        'https://app.example.com:8443/signed-out',
      ),
    ).toBe(false);
  });

  it('ignores only the port for an http loopback registration (RFC 8252 §7.3)', () => {
    expect(
      oAuthRedirectOriginMatches(
        'http://localhost:4200/auth/callback',
        'http://localhost:4213/signed-out',
      ),
    ).toBe(true);
    expect(oAuthRedirectOriginMatches('http://[::1]:4200/cb', 'http://[::1]:4213/signed-out')).toBe(
      true,
    );
  });

  it('still rejects a different scheme or host for a loopback registration', () => {
    expect(
      oAuthRedirectOriginMatches('http://localhost:4200/cb', 'https://localhost:4213/signed-out'),
    ).toBe(false);
    expect(
      oAuthRedirectOriginMatches('http://localhost:4200/cb', 'http://127.0.0.1:4213/signed-out'),
    ).toBe(false);
    expect(
      oAuthRedirectOriginMatches(
        'http://localhost:4200/cb',
        'http://localhost:4213@evil.example.com/signed-out',
      ),
    ).toBe(false);
  });

  it('never relaxes the port of a non-loopback http registration', () => {
    expect(
      oAuthRedirectOriginMatches('http://app.example.com:4200/cb', 'http://app.example.com:4213/x'),
    ).toBe(false);
  });
});
