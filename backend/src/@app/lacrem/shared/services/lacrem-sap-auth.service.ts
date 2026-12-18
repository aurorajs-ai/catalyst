/**
 * LacremSapAuthService
 *
 * Obtains and caches an OAuth2 `client_credentials` token from SAP UAA.
 *
 * Caching strategy (design decision D6):
 *   - The token is stored in CACHE_MANAGER under a single constant key.
 *   - TTL = (expires_in - 60) seconds: the token is evicted 60 seconds before
 *     the actual SAP expiry to absorb clock drift and network latency.
 *   - When a caller receives a 401, it calls invalidateToken() to force a fresh
 *     fetch on the next getAccessToken() call (single retry pattern).
 *
 * Config keys consumed (SOPS-managed, via backend/.env):
 *   LACREM_SAP_TOKEN_URL    — SAP UAA token endpoint
 *   LACREM_SAP_CLIENT_ID    — OAuth2 client identifier
 *   LACREM_SAP_CLIENT_SECRET — OAuth2 client secret
 */

import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import type { HttpService } from '@nestjs/axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
import { firstValueFrom } from 'rxjs';
import { LACREM_HTTP_MONITOR_DECLARATION } from './lacrem-http-monitor.declaration.js';

/**
 * Shape of the token response returned by the SAP UAA endpoint.
 * Only the fields the service actually reads are declared here.
 */
interface SapTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

@Injectable()
export class LacremSapAuthService {
  /**
   * Cache key under which the SAP access token is stored.
   * Exposed as a static constant so tests can reference it without hardcoding strings.
   */
  static readonly CACHE_KEY = 'lacrem:sap:access-token';

  private readonly logger = new Logger(LacremSapAuthService.name);

  private readonly httpService: HttpService;

  constructor(
    private readonly configService: ConfigService,
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    this.httpService = httpMonitor.createHttpService(LACREM_HTTP_MONITOR_DECLARATION);
  }

  /**
   * Evicts the cached token so that the next call to getAccessToken() fetches
   * a fresh one from SAP UAA. Call this when a downstream request returns 401.
   *
   * Awaited by design: LacremDatasphereService calls getAccessToken() again
   * immediately after this, and an unresolved deletion would let that retry
   * read the still-cached, already-401'd token.
   */
  async invalidateToken(): Promise<void> {
    await this.cacheManager.del(LacremSapAuthService.CACHE_KEY);
  }

  /**
   * Returns a valid SAP UAA access token.
   *
   * If a non-expired token is present in CACHE_MANAGER it is returned immediately.
   * Otherwise a new `client_credentials` grant is requested from SAP UAA, stored
   * in the cache with TTL = (expires_in - 60) * 1000 ms, and returned.
   */
  async getAccessToken(): Promise<string> {
    const cached = await this.cacheManager.get<string>(LacremSapAuthService.CACHE_KEY);
    if (cached) {
      return cached;
    }

    const tokenUrl = this.configService.getOrThrow<string>('LACREM_SAP_TOKEN_URL');
    const clientId = this.configService.getOrThrow<string>('LACREM_SAP_CLIENT_ID');
    const clientSecret = this.configService.getOrThrow<string>('LACREM_SAP_CLIENT_SECRET');

    const params = new URLSearchParams();
    params.append('grant_type', 'client_credentials');

    const { data } = await firstValueFrom(
      this.httpService.post<SapTokenResponse>(tokenUrl, params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        auth: { username: clientId, password: clientSecret },
      }),
    );

    // Store with a 60-second safety margin before the real expiry.
    const ttlMs = (data.expires_in - 60) * 1000;
    await this.cacheManager.set(LacremSapAuthService.CACHE_KEY, data.access_token, ttlMs);

    this.logger.debug('SAP UAA token refreshed and cached.');
    return data.access_token;
  }
}
