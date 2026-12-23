// Sub-barrel import: the '@aurora/modules' root barrel evaluates AuthenticationModule, which
// HR-MODGRAPH-001 requires stay a leaf.
import { resolveAuthenticationMode } from '@aurora/modules/authentication/domain/index.js';
import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { InvalidGrantError } from '../../domain/errors/index.js';
import type { OAuthClientIdentification, OAuthCreateTokenResponse } from '../../domain/index.js';
import { OAuthCreateTokenHandler } from '../create-token/o-auth-create-token.handler.js';
import { OAuthRevokeTokenHandler } from '../revoke-token/o-auth-revoke-token.handler.js';
import type { OAuthBrowserSessionClient } from './o-auth-browser-session.service.js';

/** Must stay below the renewal lease: a grant that outlives it would run beside a second one. */
const HUB_TIMEOUT_MS = 8_000;

export type OAuthBrowserSessionRefreshResult =
  | { kind: 'granted'; accessToken: string; refreshToken: string; expiresIn: number }
  /** `invalid_grant`: the issuer will never accept this refresh token again. */
  | { kind: 'refused' }
  /** Any other failure: the same token may work later. */
  | { kind: 'unavailable' };

/** The authorization code of a login and the PKCE verifier that was stored for it. */
export interface OAuthBrowserSessionCodeGrant {
  code: string;
  codeVerifier: string;
}

export type OAuthBrowserSessionExchangeResult =
  | {
      kind: 'granted';
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      accountId: string;
    }
  /** `invalid_grant`: the code or its proofs are not good. */
  | { kind: 'refused' }
  /** Any other refusal of the request or of this client. */
  | { kind: 'rejected' }
  /** The issuer did not answer, or failed. */
  | { kind: 'unavailable' };

/**
 * The browser session as the client of its issuer: the flows of this backend in `local-provider`
 * mode, the hub over HTTP in `aurora-hub` mode.
 *
 * No error leaves this class. An HTTP error carries the request, and with it the client secret
 * and the token, so only the status and the OAuth error code are logged.
 */
@Injectable()
export class OAuthBrowserSessionIssuerService {
  private readonly logger = new Logger(OAuthBrowserSessionIssuerService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly createTokenHandler: OAuthCreateTokenHandler,
    private readonly revokeTokenHandler: OAuthRevokeTokenHandler,
  ) {}

  /** Where the browser goes to authorize. Relative in local mode: it is this same backend. */
  authorizeUrl(state: string, codeChallenge: string): string {
    const query = new URLSearchParams({
      client_id: this.identification().clientId,
      redirect_uri: this.redirectUri(),
      response_type: 'code',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return `${this.issuerOrigin()}/api/o-auth/authorize?${query}`;
  }

  /** Where the browser goes to end the session it holds at the issuer. */
  logoutUrl(state: string): string {
    // In local mode the registered redirect, whose origin the logout demands, is built from
    // the sign-in frontend.
    const frontendUrl = this.isHub()
      ? this.configService.get<string>('APP_FRONTEND_URL', 'http://localhost:4200')
      : this.signInFrontendUrl();
    const query = new URLSearchParams({
      client_id: this.identification().clientId,
      post_logout_redirect_uri: `${frontendUrl}/signed-out`,
      state,
    });
    return `${this.issuerOrigin()}/api/o-auth/logout?${query}`;
  }

  async exchange(
    { code, codeVerifier }: OAuthBrowserSessionCodeGrant,
    client: OAuthBrowserSessionClient,
  ): Promise<OAuthBrowserSessionExchangeResult> {
    const redirectUri = this.redirectUri();
    try {
      const response = this.isHub()
        ? await this.postToHub<OAuthCreateTokenResponse>('token', {
            grant_type: 'authorization_code',
            code,
            redirect_uri: redirectUri,
            code_verifier: codeVerifier,
          })
        : await this.createTokenHandler.main({
            ...this.identification(),
            grantType: 'AUTHORIZATION_CODE',
            code,
            redirectUri,
            codeVerifier,
            ...client,
          });

      const granted = this.granted(response);
      if (granted.kind !== 'granted') return granted;

      return { ...granted, accountId: subjectOf(granted.accessToken) };
    } catch (error) {
      this.logger.warn(`The authorization code grant failed: ${this.describe(error)}`);
      if (this.isInvalidGrant(error)) return { kind: 'refused' };

      return { kind: this.isRejection(error) ? 'rejected' : 'unavailable' };
    }
  }

  async refresh(
    refreshToken: string,
    client: OAuthBrowserSessionClient,
  ): Promise<OAuthBrowserSessionRefreshResult> {
    try {
      const response = this.isHub()
        ? await this.postToHub<OAuthCreateTokenResponse>('token', {
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
          })
        : await this.createTokenHandler.main({
            ...this.identification(),
            grantType: 'REFRESH_TOKEN',
            refreshToken,
            ...client,
          });

      return this.granted(response);
    } catch (error) {
      if (this.isInvalidGrant(error)) return { kind: 'refused' };

      this.logger.warn(`The refresh grant failed: ${this.describe(error)}`);
      return { kind: 'unavailable' };
    }
  }

  /** Best-effort: the session ends whether or not the issuer answers. */
  async revoke(
    token: string,
    tokenTypeHint: 'refresh_token' | 'access_token' = 'refresh_token',
  ): Promise<void> {
    try {
      if (this.isHub()) {
        await this.postToHub('revoke', { token, token_type_hint: tokenTypeHint });
        return;
      }

      await this.revokeTokenHandler.main({ ...this.identification(), token, tokenTypeHint });
    } catch (error) {
      this.logger.warn(`The revocation of a token failed: ${this.describe(error)}`);
    }
  }

  private granted(
    response: OAuthCreateTokenResponse,
  ): Extract<OAuthBrowserSessionRefreshResult, { kind: 'granted' | 'unavailable' }> {
    const { access_token, refresh_token, expires_in } = response;
    if (!access_token || !refresh_token || !expires_in) {
      this.logger.warn('The token grant answered without a token pair.');
      return { kind: 'unavailable' };
    }

    return {
      kind: 'granted',
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresIn: expires_in,
    };
  }

  private isHub(): boolean {
    const mode = resolveAuthenticationMode(this.configService.get<string>('OAUTH_STRATEGY'));
    return mode === 'aurora-hub';
  }

  private issuerOrigin(): string {
    return this.isHub() ? this.hubUrl() : '';
  }

  private hubUrl(): string {
    return this.configService.get<string>('OAUTH_HUB_SERVER_URL', 'http://localhost:8080');
  }

  private signInFrontendUrl(): string {
    return this.configService.get<string>('OAUTH_SIGN_IN_FRONTEND_URL', 'http://localhost:4200');
  }

  private redirectUri(): string {
    return this.isHub()
      ? this.configService.get<string>('OAUTH_REDIRECT_URI', 'http://localhost:4200/callback')
      : `${this.signInFrontendUrl()}/auth/callback`;
  }

  private identification(): OAuthClientIdentification {
    return {
      clientId: this.configService.get<string>('OAUTH_APPLICATION_CODE', ''),
      clientSecret: this.configService.get<string>('OAUTH_APPLICATION_SECRET', ''),
      clientAuthMethod: 'basic',
    };
  }

  private async postToHub<T>(
    endpoint: 'token' | 'revoke',
    form: Record<string, string>,
  ): Promise<T> {
    const { clientId, clientSecret } = this.identification();
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    const response = await lastValueFrom(
      this.httpService.post<T>(
        `${this.hubUrl()}/api/o-auth/${endpoint}`,
        new URLSearchParams(form).toString(),
        {
          headers: {
            Authorization: `Basic ${basic}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          signal: AbortSignal.timeout(HUB_TIMEOUT_MS),
        },
      ),
    );

    return response.data;
  }

  private isInvalidGrant(error: unknown): boolean {
    if (error instanceof InvalidGrantError) return true;
    return (error as HubFailure).response?.data?.error === 'invalid_grant';
  }

  /** A 4xx answer that will repeat; 429 is one that passes. */
  private isRejection(error: unknown): boolean {
    const status =
      error instanceof HttpException ? error.getStatus() : (error as HubFailure).response?.status;
    return status >= 400 && status < 500 && status !== 429;
  }

  private describe(error: unknown): string {
    const { response, name } = error as HubFailure;
    if (response?.status) return `HTTP ${response.status} ${response.data?.error ?? ''}`.trim();
    return name;
  }
}

/** The only fields of a failure that are safe to read. */
interface HubFailure {
  name: string;
  response?: { status?: number; data?: { error?: string } };
}

/**
 * The `sub` of an access token that the issuer itself has just returned over a direct call, so
 * its signature proves nothing more here; every request that uses it verifies it.
 */
function subjectOf(accessToken: string): string {
  const [, payload] = accessToken.split('.');
  return (JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string }).sub;
}
