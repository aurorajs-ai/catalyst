import { parseAllowedOrigins } from '@aurora/services/index.js';
import { ForbiddenException, type Logger } from '@nestjs/common';
import { BROWSER_SESSION_KEY_HEADER } from '../../domain/ports/browser-session-resolver.port.js';

/**
 * Refuses with 403 a cookie request that a page of another site could have forged: such a page can
 * make the browser send the cookie, but it cannot set the custom header without a preflight. A
 * request without `Origin` is a same-origin read, which the header covers.
 *
 * @rule BR-OAUTH-BROWSERSESSION-003
 * @param allowedOrigins - The value of `APP_CORS_ORIGIN`.
 */
export function assertBrowserSessionRequestNotForged(
  request: { headers: { origin?: string; [BROWSER_SESSION_KEY_HEADER]?: string | string[] } },
  allowedOrigins: string | undefined,
  logger: Logger,
): void {
  const { origin } = request.headers;
  let cause: string | null = null;

  if (request.headers[BROWSER_SESSION_KEY_HEADER] === undefined) {
    cause = 'the header X-Aurora-Session is missing';
  } else if (origin !== undefined && !parseAllowedOrigins(allowedOrigins).includes(origin)) {
    cause = `the Origin "${origin}" is not listed in APP_CORS_ORIGIN`;
  }
  if (!cause) return;

  logger.warn(`Cookie session request refused: ${cause}.`);
  throw new ForbiddenException({
    statusCode: 403,
    error: 'Forbidden',
    message: 'The request did not prove its origin.',
  });
}
