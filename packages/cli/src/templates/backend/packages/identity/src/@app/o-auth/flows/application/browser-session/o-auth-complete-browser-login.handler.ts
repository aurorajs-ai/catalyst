import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InvalidClientError,
  InvalidGrantError,
  OAuthBrowserSessionDisabledError,
  OAuthBrowserSessionUnavailableError,
} from '../../domain/errors/index.js';
import type { OAuthBrowserSessionState } from '../../domain/flows.types.js';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';
import { oAuthBrowserSessionState } from './o-auth-browser-session-state.js';
import {
  type OAuthBrowserSessionClient,
  OAuthBrowserSessionService,
} from './o-auth-browser-session.service.js';
import { oAuthIsBrowserSessionEnabled } from './o-auth-is-browser-session-enabled.js';
import { PkceVerifierStoreService } from './pkce/index.js';

export interface OAuthCompleteBrowserLoginInput {
  code: string;
  state: string;
  loginToken: string | null;
  /** The session cookie that the browser already holds. */
  previousSessionToken: string | null;
  client: OAuthBrowserSessionClient;
}

export interface OAuthCompletedBrowserLogin {
  sessionToken: string;
  state: OAuthBrowserSessionState;
  expiresAt: Date;
}

@Injectable()
export class OAuthCompleteBrowserLoginHandler {
  private readonly logger = new Logger(OAuthCompleteBrowserLoginHandler.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly verifierStore: PkceVerifierStoreService,
    private readonly issuer: OAuthBrowserSessionIssuerService,
    private readonly sessionService: OAuthBrowserSessionService,
  ) {}

  /**
   * @rule BR-OAUTH-AUTHCODE-001 — the `state` allows one exchange, and only the browser that
   * started the login can spend it.
   */
  async main(input: OAuthCompleteBrowserLoginInput): Promise<OAuthCompletedBrowserLogin> {
    if (!oAuthIsBrowserSessionEnabled(this.configService)) {
      throw new OAuthBrowserSessionDisabledError();
    }

    // Taken before the grant, so two concurrent calls cannot both exchange.
    const codeVerifier = this.verifierStore.take(input.state, input.loginToken);
    if (!codeVerifier) throw new InvalidGrantError();

    const grant = await this.issuer.exchange({ code: input.code, codeVerifier }, input.client);
    if (grant.kind === 'refused') throw new InvalidGrantError();
    if (grant.kind === 'rejected') throw new InvalidClientError();
    if (grant.kind === 'unavailable') throw new OAuthBrowserSessionUnavailableError();

    if (input.previousSessionToken) await this.endPrevious(input.previousSessionToken);

    const { accountId, accessToken, refreshToken, expiresIn } = grant;
    const { sessionToken, identityKey, expiresAt } = await this.sessionService.open({
      accountId,
      accessToken,
      refreshToken,
      expiresIn,
    });

    return {
      sessionToken,
      expiresAt,
      state: oAuthBrowserSessionState({
        accountId,
        actorAccountId: null,
        identityKey,
        expiresAt,
      }),
    };
  }

  private async endPrevious(sessionToken: string): Promise<void> {
    try {
      await this.sessionService.end(sessionToken);
    } catch {
      // The error of a query carries its parameters, so it is not logged.
      this.logger.warn('The previous browser session could not be ended.');
    }
  }
}
