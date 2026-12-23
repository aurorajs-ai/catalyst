import type { ConfigService } from '@nestjs/config';
import {
  oAuthBrowserLoginCookieName,
  oAuthBrowserSessionCookieName,
} from './o-auth-browser-session-cookie-name.function.js';

/**
 * `Set-Cookie` value of the browser session cookie, for every writer of it: a browser replaces a
 * cookie only when name and attributes agree. An expiry in the past deletes it.
 */
export const oAuthSerializeBrowserSessionCookie = (
  configService: ConfigService,
  value: string,
  expiresAt: Date,
): string =>
  serialize(configService, oAuthBrowserSessionCookieName(configService), value, expiresAt);

/** `Set-Cookie` value of the login cookie. */
export const oAuthSerializeBrowserLoginCookie = (
  configService: ConfigService,
  value: string,
  expiresAt: Date,
): string => serialize(configService, oAuthBrowserLoginCookieName(configService), value, expiresAt);

const serialize = (
  configService: ConfigService,
  name: string,
  value: string,
  expiresAt: Date,
): string => {
  const secure = configService.get<string>('OAUTH_BROWSER_SESSION_COOKIE_SECURE') !== 'false';

  return [
    `${name}=${value}`,
    'Path=/',
    `Expires=${expiresAt.toUTCString()}`,
    'HttpOnly',
    ...(secure ? ['Secure'] : []),
    'SameSite=Strict',
  ].join('; ');
};
