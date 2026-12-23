import { oAuthBrowserSessionCookieName, oAuthParseCookie } from '@app/o-auth/shared/index.js';
import { BROWSER_SESSION_KEY_HEADER } from '@aurora/modules/authentication/domain/ports/index.js';
import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

/**
 * The session and identity key of a request that the session cookie authenticated. A request with
 * an `Authorization` header is refused: its principal is that of the header, and it would act on
 * the session of whoever the cookie names.
 */
export const oAuthReadCookieSessionRequest = (
  req: Request,
  configService: ConfigService,
): { sessionToken: string; identityKey: string } => {
  const sessionToken = oAuthParseCookie(
    req.headers.cookie,
    oAuthBrowserSessionCookieName(configService),
  );
  if (req.headers.authorization !== undefined || !sessionToken) {
    throw new ForbiddenException('Only a browser session can impersonate through this endpoint.');
  }

  return { sessionToken, identityKey: String(req.headers[BROWSER_SESSION_KEY_HEADER]) };
};
