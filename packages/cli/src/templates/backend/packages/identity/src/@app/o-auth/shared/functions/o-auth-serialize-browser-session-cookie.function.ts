import type { ConfigService } from '@nestjs/config';
import { oAuthBrowserSessionCookieName } from './o-auth-browser-session-cookie-name.function.js';

/**
 * `Set-Cookie` value of the browser session cookie, for every writer of it: a browser replaces a
 * cookie only when name and attributes agree. An expiry in the past deletes it.
 */
export const oAuthSerializeBrowserSessionCookie = (
  configService: ConfigService,
  value: string,
  expiresAt: Date,
): string => {
  const secure = configService.get<string>('OAUTH_BROWSER_SESSION_COOKIE_SECURE') !== 'false';

  return [
    `${oAuthBrowserSessionCookieName(configService)}=${value}`,
    'Path=/',
    `Expires=${expiresAt.toUTCString()}`,
    'HttpOnly',
    ...(secure ? ['Secure'] : []),
    'SameSite=Strict',
  ].join('; ');
};
