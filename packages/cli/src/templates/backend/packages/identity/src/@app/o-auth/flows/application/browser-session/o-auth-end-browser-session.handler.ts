import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuthBrowserSessionService } from './o-auth-browser-session.service.js';
import { oAuthIsBrowserSessionEnabled } from './o-auth-is-browser-session-enabled.js';

/** Sign-out: ends the session of the cookie and revokes its tokens, best-effort. */
@Injectable()
export class OAuthEndBrowserSessionHandler {
  constructor(
    private readonly configService: ConfigService,
    private readonly sessionService: OAuthBrowserSessionService,
  ) {}

  async main(sessionToken: string | null): Promise<void> {
    if (!sessionToken || !oAuthIsBrowserSessionEnabled(this.configService)) return;

    await this.sessionService.end(sessionToken);
  }
}
