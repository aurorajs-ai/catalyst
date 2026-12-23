// Sub-barrel import: the '@aurora/modules' root barrel evaluates AuthenticationModule, which
// HR-MODGRAPH-001 requires stay a leaf.
import { resolveAuthenticationMode } from '@aurora/modules/authentication/domain/index.js';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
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
  async revoke(refreshToken: string): Promise<void> {
    try {
      if (this.isHub()) {
        await this.postToHub('revoke', { token: refreshToken, token_type_hint: 'refresh_token' });
        return;
      }

      await this.revokeTokenHandler.main({
        ...this.identification(),
        token: refreshToken,
        tokenTypeHint: 'refresh_token',
      });
    } catch (error) {
      this.logger.warn(`The revocation of a refresh token failed: ${this.describe(error)}`);
    }
  }

  private granted(response: OAuthCreateTokenResponse): OAuthBrowserSessionRefreshResult {
    const { access_token, refresh_token, expires_in } = response;
    if (!access_token || !refresh_token || !expires_in) {
      this.logger.warn('The refresh grant answered without a token pair.');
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
    const hubUrl = this.configService.get<string>('OAUTH_HUB_SERVER_URL', 'http://localhost:8080');
    const { clientId, clientSecret } = this.identification();
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    const response = await lastValueFrom(
      this.httpService.post<T>(
        `${hubUrl}/api/o-auth/${endpoint}`,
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
