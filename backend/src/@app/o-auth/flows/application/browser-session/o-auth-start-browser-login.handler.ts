import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { OAuthBrowserSessionDisabledError } from '../../domain/errors/index.js';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';
import { oAuthIsBrowserSessionEnabled } from './o-auth-is-browser-session-enabled.js';
import {
  generatePkceChallenge,
  generatePkceVerifier,
  PKCE_LOGIN_TTL_MS,
  PkceVerifierStoreService,
} from './pkce/index.js';

export interface OAuthStartedBrowserLogin {
  redirectUrl: string;
  /** Value of the login cookie, which binds the `state` to this browser. */
  loginToken: string;
  loginExpiresAt: Date;
}

@Injectable()
export class OAuthStartBrowserLoginHandler {
  constructor(
    private readonly configService: ConfigService,
    private readonly verifierStore: PkceVerifierStoreService,
    private readonly issuer: OAuthBrowserSessionIssuerService,
  ) {}

  /** @param presentedLoginToken - The login cookie of the browser, when it holds a live one. */
  main(presentedLoginToken: string | null): OAuthStartedBrowserLogin {
    if (!oAuthIsBrowserSessionEnabled(this.configService)) {
      throw new OAuthBrowserSessionDisabledError();
    }

    const state = randomBytes(16).toString('hex');
    const codeVerifier = generatePkceVerifier();
    // Reused: a second tab must not replace the cookie that the first login is bound to.
    const loginToken = presentedLoginToken ?? randomBytes(32).toString('base64url');
    this.verifierStore.put(state, codeVerifier, loginToken);

    return {
      redirectUrl: this.issuer.authorizeUrl(state, generatePkceChallenge(codeVerifier)),
      loginToken,
      loginExpiresAt: new Date(Date.now() + PKCE_LOGIN_TTL_MS),
    };
  }
}
