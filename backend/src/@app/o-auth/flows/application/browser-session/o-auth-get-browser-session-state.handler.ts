import { BROWSER_SESSION_RESOLUTION_KIND } from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuthBrowserSessionUnavailableError } from '../../domain/errors/index.js';
import type { OAuthBrowserSessionState } from '../../domain/flows.types.js';
import { oAuthBrowserSessionState } from './o-auth-browser-session-state.js';
import {
  type OAuthBrowserSessionClient,
  OAuthBrowserSessionService,
} from './o-auth-browser-session.service.js';
import { oAuthIsBrowserSessionEnabled } from './o-auth-is-browser-session-enabled.js';

const ANONYMOUS_STATE: OAuthBrowserSessionState = {
  isAuthenticated: false,
  accountId: null,
  actorAccountId: null,
  identityKey: null,
  expiresAt: null,
};

export interface OAuthReadBrowserSession {
  state: OAuthBrowserSessionState;
  /** True when this read is the one that ended the session, so its cookie must go. */
  endedNow: boolean;
}

@Injectable()
export class OAuthGetBrowserSessionStateHandler {
  constructor(
    private readonly configService: ConfigService,
    private readonly sessionService: OAuthBrowserSessionService,
  ) {}

  async main(
    sessionToken: string | null,
    client: OAuthBrowserSessionClient,
  ): Promise<OAuthReadBrowserSession> {
    if (!sessionToken || !oAuthIsBrowserSessionEnabled(this.configService)) {
      return { state: ANONYMOUS_STATE, endedNow: false };
    }

    const resolution = await this.sessionService.resolve(sessionToken, client);
    // The session is kept, so it must not read as signed out.
    if (resolution.kind === BROWSER_SESSION_RESOLUTION_KIND.UNAVAILABLE) {
      throw new OAuthBrowserSessionUnavailableError();
    }
    if (resolution.kind === BROWSER_SESSION_RESOLUTION_KIND.ENDED) {
      return { state: ANONYMOUS_STATE, endedNow: resolution.endedNow };
    }

    return { state: oAuthBrowserSessionState(resolution.session), endedNow: false };
  }
}
