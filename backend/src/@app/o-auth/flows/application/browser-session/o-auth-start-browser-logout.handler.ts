import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';

/** RP-initiated logout: where the browser goes to end the session it holds at the issuer. */
@Injectable()
export class OAuthStartBrowserLogoutHandler {
  constructor(private readonly issuer: OAuthBrowserSessionIssuerService) {}

  main(): string {
    return this.issuer.logoutUrl(randomBytes(16).toString('hex'));
  }
}
