import { RequestContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { InvalidTokenError } from '../../domain/errors/index.js';
import {
  BROWSER_SESSION_RESOLUTION_KIND,
  BROWSER_SESSION_RESOLVER,
  type BrowserSessionRequest,
  type BrowserSessionResolution,
  type IBrowserSessionResolver,
} from '../../domain/ports/index.js';
import { resolveAuthenticationMode } from '../../domain/resolve-authentication-mode.js';
import { isSameIdentityKey } from './is-same-identity-key.js';

/**
 * The cookie session as the credential of a WebSocket, as `AccessTokenLivenessService` is for a
 * token. A socket runs no HTTP guard and no request-context middleware, so both are covered here.
 */
@Injectable()
export class BrowserSessionCredentialService {
  constructor(
    private readonly configService: ConfigService,
    @Inject(BROWSER_SESSION_RESOLVER) private readonly sessionResolver: IBrowserSessionResolver,
  ) {}

  hasSessionCookie(request: BrowserSessionRequest): boolean {
    const mode = resolveAuthenticationMode(this.configService.get<string>('OAUTH_STRATEGY'));
    return mode !== 'none' && this.sessionResolver.hasSessionCookie(request);
  }

  /**
   * Gives the access token of the session to `check` and returns its result. A parallel request can
   * rotate the pair between the read and the check, and a rotation revokes the previous token at
   * once, so a refused token is resolved one more time.
   *
   * Returns null when the session is kept but its tokens cannot be renewed now. Throws
   * `InvalidTokenError` when the session is over, is under another identity key or its token is
   * refused.
   */
  async authenticate<T>(
    request: BrowserSessionRequest,
    identityKey: string,
    check: (accessToken: string) => Promise<T>,
  ): Promise<T | null> {
    const token = await this.resolveToken(request, identityKey);
    if (token === null) return null;

    try {
      return await check(token);
    } catch (error) {
      if (!(error instanceof InvalidTokenError)) throw error;

      const renewed = await this.resolveToken(request, identityKey, token);
      if (renewed === null) return null;
      if (renewed === token) throw error;

      return check(renewed);
    }
  }

  /** A renewal writes audited rows, which need an open request context. */
  private async resolveToken(
    request: BrowserSessionRequest,
    identityKey: string,
    refusedAccessToken?: string,
  ): Promise<string | null> {
    let resolution!: BrowserSessionResolution;
    await RequestContext.run(
      { correlationId: randomUUID(), actor: null, impersonatedBy: null, tenants: [] },
      async () => {
        resolution = await this.sessionResolver.resolve(request, refusedAccessToken);
      },
    );

    if (resolution.kind === BROWSER_SESSION_RESOLUTION_KIND.UNAVAILABLE) return null;
    if (resolution.kind !== BROWSER_SESSION_RESOLUTION_KIND.RESOLVED) {
      throw new InvalidTokenError('The browser session has ended.');
    }
    if (!isSameIdentityKey(identityKey, resolution.session.identityKey)) {
      throw new InvalidTokenError('The identity key is not that of the session.');
    }
    return resolution.session.accessToken;
  }
}
