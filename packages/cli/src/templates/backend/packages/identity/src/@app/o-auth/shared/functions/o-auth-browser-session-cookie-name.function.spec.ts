import type { ConfigService } from '@nestjs/config';
import { oAuthBrowserSessionCookieName } from './o-auth-browser-session-cookie-name.function.js';

const config = (env: Record<string, string>) =>
  ({
    get: (key: string, fallback?: string) =>
      ({ OAUTH_APPLICATION_CODE: 'aurora', ...env })[key] ?? fallback,
  }) as unknown as ConfigService;

describe('oAuthBrowserSessionCookieName', () => {
  it('carries the __Host-Http- prefix and the application code by default', () => {
    expect(oAuthBrowserSessionCookieName(config({}))).toBe('__Host-Http-aurora-session-aurora');
  });

  it('has no prefix when the cookie is not secure', () => {
    const name = oAuthBrowserSessionCookieName(
      config({ OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'false' }),
    );

    expect(name).toBe('aurora-session-aurora');
  });

  it('adds the suffix when one is set', () => {
    const name = oAuthBrowserSessionCookieName(
      config({ OAUTH_BROWSER_SESSION_COOKIE_SUFFIX: 't524' }),
    );

    expect(name).toBe('__Host-Http-aurora-session-aurora-t524');
  });

  it('keeps the name a valid token for any application code', () => {
    const name = oAuthBrowserSessionCookieName(
      config({ OAUTH_APPLICATION_CODE: 'https://app.test/a(1); b=2' }),
    );

    // RFC 6265 §4.1.1: a cookie name is an RFC 9110 token.
    expect(name).toMatch(/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/);
    expect(name).not.toBe(
      oAuthBrowserSessionCookieName(config({ OAUTH_APPLICATION_CODE: 'https://app.test/a' })),
    );
  });
});
