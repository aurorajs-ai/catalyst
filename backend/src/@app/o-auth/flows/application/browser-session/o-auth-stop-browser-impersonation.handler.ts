import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OAuthBrowserSessionDisabledError,
  OAuthBrowserSessionIdentityChangedError,
} from '../../domain/errors/index.js';
import type { OAuthBrowserSessionState } from '../../domain/flows.types.js';
import { oAuthBrowserSessionState } from './o-auth-browser-session-state.js';
import { OAuthBrowserSessionService } from './o-auth-browser-session.service.js';
import { oAuthIsBrowserSessionEnabled } from './o-auth-is-browser-session-enabled.js';

/** Returns a session to its operator. With no impersonation it answers the unchanged state. */
@Injectable()
export class OAuthStopBrowserImpersonationHandler {
  constructor(
    private readonly configService: ConfigService,
    private readonly sessionService: OAuthBrowserSessionService,
  ) {}

  async main(sessionToken: string, identityKey: string): Promise<OAuthBrowserSessionState> {
    if (!oAuthIsBrowserSessionEnabled(this.configService)) {
      throw new OAuthBrowserSessionDisabledError();
    }

    const identity = await this.sessionService.endImpersonation(sessionToken, identityKey);
    if (!identity) throw new OAuthBrowserSessionIdentityChangedError();

    return oAuthBrowserSessionState(identity);
  }
}
