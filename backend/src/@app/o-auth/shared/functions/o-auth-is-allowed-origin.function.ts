import { parseAllowedOrigins } from '@aurora/services/index.js';

/**
 * Anti login-CSRF check for the cookie-setting endpoint: `origin` must exactly match one entry of
 * the comma-separated `APP_CORS_ORIGIN` value. With the variable
 * unset or empty, only the backend's own origin is allowed. An absent `Origin` is never allowed:
 * browsers send it on every cross-origin POST, so a request without it is not a browser form post
 * this check is meant to admit.
 */
export const oAuthIsAllowedOrigin = (
  origin: string | undefined,
  allowlist: string | undefined,
  ownOrigin: string,
): boolean => {
  if (!origin) return false;

  const allowed = parseAllowedOrigins(allowlist);

  return allowed.length > 0 ? allowed.includes(origin) : origin === ownOrigin;
};
