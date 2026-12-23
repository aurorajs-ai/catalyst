import { oAuthParseCookie } from './o-auth-parse-cookie.function.js';

describe('oAuthParseCookie', () => {
  const name = '__Host-Http-aurora-session-aurora';

  it('reads the value of the named cookie among others', () => {
    expect(oAuthParseCookie(`a=1; ${name}=abc_-123; b=2`, name)).toBe('abc_-123');
  });

  it('does not match a cookie whose name only contains the name', () => {
    expect(oAuthParseCookie(`x${name}=abc; ${name}-t1=def`, name)).toBeNull();
  });

  // Node decodes the header as latin1. A browser does not apply the `__Host-` rules to a name that
  // starts with another byte, so a sibling subdomain can set that cookie.
  it.each(['\u00a0', '\u000b', '\u000c'])(
    'does not take %j as a separator before the name',
    (byte) => {
      expect(oAuthParseCookie(`${byte}${name}=planted; ${name}=genuine`, name)).toBe('genuine');
      expect(oAuthParseCookie(`${byte}${name}=planted`, name)).toBeNull();
    },
  );

  it.each([undefined, '', 'a=1', `${name}=`])('gives null for the header %j', (header) => {
    expect(oAuthParseCookie(header, name)).toBeNull();
  });
});
