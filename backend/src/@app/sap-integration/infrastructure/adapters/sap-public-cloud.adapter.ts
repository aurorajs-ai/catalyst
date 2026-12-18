import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import type { HttpService } from '@nestjs/axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
import { firstValueFrom } from 'rxjs';
import type { SapConnectionPort } from '../ports/sap-connection.port.js';
import { SAP_CONNECTION_TYPES, resolveSapConnectionType } from '../sap-connection-type.js';
import { SAP_HTTP_MONITOR_DECLARATION } from '../sap-http-monitor.declaration.js';

/** Minimum TTL floor in ms — tokens with a very short window are still cached briefly. */
const TOKEN_CACHE_FLOOR_MS = 5000;

interface SapTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

@Injectable()
export class SapPublicCloudAdapter implements SapConnectionPort, OnModuleInit {
  static readonly CACHE_KEY = 'sap-integration:connection:access-token';

  private readonly logger = new Logger(SapPublicCloudAdapter.name);

  /** Required SAP connection env vars. Either ALL are set (enabled) or NONE (inert). */
  private static readonly REQUIRED_KEYS = [
    'SAP_CONNECTION_TOKEN_URL',
    'SAP_CONNECTION_CLIENT_ID',
    'SAP_CONNECTION_CLIENT_SECRET',
    'SAP_CONNECTION_BASE_URL',
  ] as const;

  /** False until onModuleInit confirms the full SAP connection config is present. */
  private configured = false;

  private readonly httpService: HttpService;

  constructor(
    private readonly configService: ConfigService,
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    this.httpService = httpMonitor.createHttpService(SAP_HTTP_MONITOR_DECLARATION);
  }

  /**
   * Validates the SAP connection config at bootstrap WITHOUT crashing app boot when
   * SAP integration is simply not configured. The BC is additive/inert (design D7 +
   * Rollback): absent config => disabled (warn, no throw); the SAP client/projector
   * never run unless events flow. A PARTIAL config (some vars set, others missing) is a
   * genuine misconfiguration => fail-fast at boot.
   *
   * Type-gate (Phase C / D3): when SAP_CONNECTION_TYPE selects a DIFFERENT adapter,
   * this adapter stays inert immediately without inspecting its own vars. Both adapters
   * share SAP_CONNECTION_BASE_URL — without the gate, the Public Cloud adapter would
   * misdetect BASE_URL-present + OAuth-vars-absent as a partial config and fail-fast,
   * crashing boot when on-premise is selected.
   */
  async onModuleInit(): Promise<void> {
    const selectedType = resolveSapConnectionType(this.configService);

    if (selectedType !== SAP_CONNECTION_TYPES.PUBLIC_CLOUD) {
      this.configured = false;
      this.logger.debug(
        `SAP_CONNECTION_TYPE="${selectedType}" — SapPublicCloudAdapter is not the selected type, staying inert.`,
      );
      return;
    }

    const present = SapPublicCloudAdapter.REQUIRED_KEYS.filter((key) => {
      const value = this.configService.get<string>(key);
      return value != null && value !== '';
    });

    if (present.length === 0) {
      this.configured = false;
      this.logger.warn(
        'SAP connection not configured (SAP_CONNECTION_* absent) — SAP integration is inert. ' +
          'Set SAP_CONNECTION_TOKEN_URL/CLIENT_ID/CLIENT_SECRET/BASE_URL to enable outbound SAP calls.',
      );
      return;
    }

    if (present.length < SapPublicCloudAdapter.REQUIRED_KEYS.length) {
      const missing = SapPublicCloudAdapter.REQUIRED_KEYS.filter((key) => !present.includes(key));
      throw new InternalServerErrorException(
        `SAP connection is partially configured — missing: ${missing.join(', ')}. ` +
          'Set all SAP_CONNECTION_* vars or none.',
      );
    }

    this.configured = true;
    this.logger.log('SAP connection configuration validated.');
  }

  /** Throws a clear error if the adapter is used while SAP integration is disabled. */
  private assertConfigured(): void {
    if (!this.configured) {
      throw new InternalServerErrorException(
        'SAP integration is not configured. Set SAP_CONNECTION_TOKEN_URL, SAP_CONNECTION_CLIENT_ID, ' +
          'SAP_CONNECTION_CLIENT_SECRET and SAP_CONNECTION_BASE_URL to use it.',
      );
    }
  }

  getBaseUrl(): string {
    this.assertConfigured();
    return this.configService.getOrThrow<string>('SAP_CONNECTION_BASE_URL');
  }

  /**
   * Returns `Bearer <token>` — the full Authorization header value for OAuth2 CC.
   * Serves the cached token when available; triggers an OAuth2 refresh otherwise.
   */
  async getAuthorizationHeader(): Promise<string> {
    this.assertConfigured();
    const cached = await this.cacheManager.get<string>(SapPublicCloudAdapter.CACHE_KEY);
    if (cached) {
      return `Bearer ${cached}`;
    }

    const tokenUrl = this.configService.getOrThrow<string>('SAP_CONNECTION_TOKEN_URL');
    const clientId = this.configService.getOrThrow<string>('SAP_CONNECTION_CLIENT_ID');
    const clientSecret = this.configService.getOrThrow<string>('SAP_CONNECTION_CLIENT_SECRET');

    const params = new URLSearchParams();
    params.append('grant_type', 'client_credentials');

    try {
      const { data } = await firstValueFrom(
        this.httpService.post<SapTokenResponse>(tokenUrl, params.toString(), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          auth: { username: clientId, password: clientSecret },
        }),
      );

      // F8: apply a floor so tokens with very short expires_in are still cached
      // briefly rather than getting a negative or zero TTL, which would cause
      // cache-manager to store indefinitely or skip caching entirely.
      const ttlMs = Math.max(TOKEN_CACHE_FLOOR_MS, (data.expires_in - 60) * 1000);
      await this.cacheManager.set(SapPublicCloudAdapter.CACHE_KEY, data.access_token, ttlMs);

      this.logger.debug('SAP connection token refreshed and cached.');
      return `Bearer ${data.access_token}`;
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;

      if (status === 401 || status === 403) {
        throw new InternalServerErrorException(
          `SAP OAuth2 authentication failed (HTTP ${status}). Check SAP_CONNECTION_CLIENT_ID and SAP_CONNECTION_CLIENT_SECRET.`,
        );
      }

      throw error;
    }
  }

  /**
   * F7: invalidate the cached OAuth2 token so the next getAuthorizationHeader() call
   * triggers a fresh OAuth2 Client Credentials flow.
   * Awaits cache.del so callers can chain on completion.
   */
  async invalidate(): Promise<void> {
    await this.cacheManager.del(SapPublicCloudAdapter.CACHE_KEY);
  }
}
