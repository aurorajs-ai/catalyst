import { OAuthBrowserSessionService } from '@app/o-auth/flows/index.js';
import {
  oAuthBrowserSessionCookieName,
  oAuthParseCookie,
  oAuthSerializeBrowserSessionCookie,
} from '@app/o-auth/shared/index.js';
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

  hasSessionCookie(request: BrowserSessionRequest): boolean {
    return this.readSessionToken(request) !== undefined;
  }

  async resolve(
    request: BrowserSessionRequest,
    refusedAccessToken?: string,
  ): Promise<BrowserSessionResolution> {
    const sessionToken = this.readSessionToken(request);
    if (!sessionToken) return { kind: BROWSER_SESSION_RESOLUTION_KIND.NONE };

    const resolution = await this.sessionService.resolve(
      sessionToken,
      { ipAddress: request.ip ?? null, userAgent: request.headers['user-agent'] ?? null },
      refusedAccessToken,
    );
    if (resolution.kind !== BROWSER_SESSION_RESOLUTION_KIND.ENDED) return resolution;

    return {
      kind: resolution.kind,
      expiredCookie: resolution.endedNow
        ? oAuthSerializeBrowserSessionCookie(this.configService, '', new Date(0))
        : null,
    };
  }

  private readSessionToken(request: BrowserSessionRequest): string | undefined {
    return (
      oAuthParseCookie(request.headers.cookie, oAuthBrowserSessionCookieName(this.configService)) ||
      undefined
    );
  }
}
