import type { ConfigService } from '@nestjs/config';

/**
 * Name of the browser session cookie, for its reader and its writer. The application code keeps
 * two applications of one host apart, because cookies ignore the port. Without `Secure` (local
 * HTTP) a browser rejects a `__Host-` name, so the prefix goes with it.
 */
export const oAuthBrowserSessionCookieName = (configService: ConfigService): string => {
  const secure = configService.get<string>('OAUTH_BROWSER_SESSION_COOKIE_SECURE') !== 'false';
  const code = configService.get<string>('OAUTH_APPLICATION_CODE', '');
  const suffix = configService.get<string>('OAUTH_BROWSER_SESSION_COOKIE_SUFFIX');
  const name = ['aurora-session', code, ...(suffix ? [suffix] : [])].map(toCookieToken).join('-');

  return secure ? `__Host-Http-${name}` : name;
};

/** An application code can be a URL; a cookie name cannot hold separators. */
const toCookieToken = (value: string): string =>
  encodeURIComponent(value).replaceAll('(', '%28').replaceAll(')', '%29');
