import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OAuthBrowserSessionDisabledError,
  OAuthBrowserSessionIdentityChangedError,
} from '../../domain/errors/index.js';
import type {
  OAuthBrowserSessionState,
  OAuthCreateImpersonateTokenInput,
} from '../../domain/flows.types.js';
import { OAuthCreateImpersonateTokenHandler } from '../impersonate-token/o-auth-create-impersonate-token.handler.js';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';
import { oAuthBrowserSessionState } from './o-auth-browser-session-state.js';
import { OAuthBrowserSessionService } from './o-auth-browser-session.service.js';
import { oAuthIsBrowserSessionEnabled } from './o-auth-is-browser-session-enabled.js';

/** The principal of the session, and the session it came from. */
export interface OAuthStartBrowserImpersonationInput extends OAuthCreateImpersonateTokenInput {
  sessionToken: string;
  /** The identity key that authenticated the request. */
  identityKey: string;
}

@Injectable()
export class OAuthStartBrowserImpersonationHandler {
  constructor(
    private readonly configService: ConfigService,
    private readonly impersonateHandler: OAuthCreateImpersonateTokenHandler,
    private readonly sessionService: OAuthBrowserSessionService,
    private readonly issuer: OAuthBrowserSessionIssuerService,
  ) {}

  /**
   * The token stays in the session, so this answers the state and never the credential.
   *
   * @rule BR-OAUTH-CREDENTIAL-001 — the vetoes are those of the impersonation flow, which this
   * calls and does not repeat.
   * @rule BR-OAUTH-CREDENTIAL-005 — the exception to the GraphQL mutation as the one transport:
   * a browser session starts an impersonation and receives no token.
   */
  async main({
    sessionToken,
    identityKey,
    ...input
  }: OAuthStartBrowserImpersonationInput): Promise<OAuthBrowserSessionState> {
    if (!oAuthIsBrowserSessionEnabled(this.configService)) {
      throw new OAuthBrowserSessionDisabledError();
    }

    const { accessToken, expiresIn } = await this.impersonateHandler.main(input);
    const started = await this.sessionService.startImpersonation(sessionToken, identityKey, {
      accountId: input.targetAccountId,
      accessToken,
      expiresIn,
    });
    if (!started) {
      // The session ended or changed identity meanwhile: nothing will ever use the token.
      await this.issuer.revoke(accessToken, 'access_token');
      throw new OAuthBrowserSessionIdentityChangedError();
    }

    return oAuthBrowserSessionState(started);
  }
}
