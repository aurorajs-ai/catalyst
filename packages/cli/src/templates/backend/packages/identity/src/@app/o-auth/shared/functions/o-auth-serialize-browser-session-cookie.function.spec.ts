import type { ConfigService } from '@nestjs/config';
import { oAuthSerializeBrowserSessionCookie } from './o-auth-serialize-browser-session-cookie.function.js';

const config = (env: Record<string, string> = {}) =>
  ({
    get: (key: string, fallback?: string) =>
      ({ OAUTH_APPLICATION_CODE: 'aurora', ...env })[key] ?? fallback,
  }) as unknown as ConfigService;

const EXPIRY = new Date('2026-12-23T22:00:00.000Z');

describe('oAuthSerializeBrowserSessionCookie', () => {
  it('writes a host cookie that scripts and other sites cannot use', () => {
    expect(oAuthSerializeBrowserSessionCookie(config(), 'value', EXPIRY)).toBe(
      '__Host-Http-aurora-session-aurora=value; Path=/; Expires=Wed, 23 Dec 2026 22:00:00 GMT; HttpOnly; Secure; SameSite=Strict',
    );
  });

  it('drops Secure and the prefix when the configuration says so', () => {
    const cookie = oAuthSerializeBrowserSessionCookie(
      config({ OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'false' }),
      'value',
      EXPIRY,
    );

    expect(cookie).toBe(
      'aurora-session-aurora=value; Path=/; Expires=Wed, 23 Dec 2026 22:00:00 GMT; HttpOnly; SameSite=Strict',
    );
  });
});
