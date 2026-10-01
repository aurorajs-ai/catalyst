import { oAuthParseHubSessionCookie } from './o-auth-parse-hub-session-cookie.function.js';

/**
 * The most attack-exposed parsing of the hub session flow: it reads an untrusted Cookie header
 * and its output decides which session row is looked up.
 */
describe('oAuthParseHubSessionCookie', () => {
  describe('when the cookie header is absent or falsy', () => {
    it('returns null for undefined', () => {
      expect(oAuthParseHubSessionCookie(undefined)).toBeNull();
    });

    it('returns null for an empty string', () => {
      expect(oAuthParseHubSessionCookie('')).toBeNull();
    });
  });

  describe('when hub_session is the only cookie', () => {
    it('extracts the value', () => {
      expect(oAuthParseHubSessionCookie('hub_session=abc123')).toBe('abc123');
    });

    it('decodes percent-encoded characters in the value', () => {
      // Cookies set via Set-Cookie are percent-encoded when they contain special chars.
      expect(oAuthParseHubSessionCookie('hub_session=hello%20world')).toBe('hello world');
    });
  });

  describe('when hub_session is not the first cookie', () => {
    it('extracts hub_session when preceded by another cookie (no space after semicolon)', () => {
      expect(oAuthParseHubSessionCookie('other=val;hub_session=token-xyz')).toBe('token-xyz');
    });

    it('extracts hub_session when preceded by another cookie (space after semicolon)', () => {
      expect(oAuthParseHubSessionCookie('other=val; hub_session=token-xyz')).toBe('token-xyz');
    });

    it('extracts hub_session when it is the middle cookie', () => {
      expect(oAuthParseHubSessionCookie('a=1; hub_session=middle-token; b=2')).toBe('middle-token');
    });

    it('extracts hub_session when it is the last cookie', () => {
      expect(oAuthParseHubSessionCookie('foo=bar; baz=qux; hub_session=last-token')).toBe(
        'last-token',
      );
    });

    it('extracts hub_session when multiple spaces follow the semicolon', () => {
      // The regex uses \s* so multiple spaces should still match.
      expect(oAuthParseHubSessionCookie('other=x;   hub_session=spaced')).toBe('spaced');
    });
  });

  describe('when hub_session is absent from the cookie header', () => {
    it('returns null when cookie header has unrelated cookies only', () => {
      expect(oAuthParseHubSessionCookie('session_id=abc; csrf=xyz')).toBeNull();
    });
  });

  describe('edge cases', () => {
    it('returns null when hub_session value is empty (hub_session=)', () => {
      // An empty cookie value is semantically absent; returning null is correct
      // because decodeURIComponent('') === '' and the regex requires [^;]+ (one or more chars).
      expect(oAuthParseHubSessionCookie('hub_session=')).toBeNull();
    });

    it('handles a cookie value that contains an equals sign (e.g. a JWT)', () => {
      // JWT values end with base64 padding '='; the regex [^;]+ captures everything
      // up to the next semicolon, so '=' inside the value is preserved.
      const jwt = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ1c2VyIn0.sig==';
      expect(oAuthParseHubSessionCookie(`hub_session=${jwt}`)).toBe(jwt);
    });

    it('returns null for a malformed percent-encoded value (decodeURIComponent would throw)', () => {
      // 'abc%' is an incomplete percent-escape sequence: decodeURIComponent('abc%') throws
      // URIError. The function MUST return null (no session) instead of propagating the error.
      expect(oAuthParseHubSessionCookie('hub_session=abc%')).toBeNull();
    });

    it('returns null for a truncated percent-encoded sequence in a multi-cookie header', () => {
      // Same failure mode with surrounding cookies: must not throw.
      expect(oAuthParseHubSessionCookie('csrf=tok; hub_session=%GG; other=x')).toBeNull();
    });
  });
});
