import { OAuthBrowserSessionService } from '@app/o-auth/flows/index.js';
import { oAuthBrowserSessionCookieName, oAuthParseCookie } from '@app/o-auth/shared/index.js';
import {
  BROWSER_SESSION_RESOLUTION_KIND,
  type BrowserSessionRequest,
  type BrowserSessionResolution,
  type IBrowserSessionResolver,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Supplies the authentication with the session that the cookie of a request names. */
@Injectable()
export class OAuthBrowserSessionResolverAdapter implements IBrowserSessionResolver {
  constructor(
    private readonly configService: ConfigService,
    private readonly sessionService: OAuthBrowserSessionService,
  ) {}

  async resolve(request: BrowserSessionRequest): Promise<BrowserSessionResolution> {
    const sessionToken = oAuthParseCookie(
      request.headers.cookie,
      oAuthBrowserSessionCookieName(this.configService),
    );
    if (!sessionToken) return { kind: BROWSER_SESSION_RESOLUTION_KIND.NONE };

    return this.sessionService.resolve(sessionToken, {
      ipAddress: request.ip ?? null,
      userAgent: request.headers['user-agent'] ?? null,
    });
  }
}
