import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

const FMP_SOURCE_ID = 'fmp';
/**
 * FMP STABLE API base. The legacy `/api/v3` + `/api/v4` bases return HTTP 403
 * ("Legacy Endpoint") for subscriptions created after 2025-08-31 — verified live 2026-07-05.
 */
export const FMP_BASE_URL = 'https://financialmodelingprep.com/stable';

function getStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } }).response?.status;
}

/**
 * Internal HTTP client for the FMP adapter — resiliency only (backoff, timeout, typed error
 * mapping). Endpoint knowledge (paths, query shape) stays in `FmpAdapter`; mapping the response
 * body to canonical models stays in `mappers/`. Mirrors `sap-integration`'s `SapClient`
 * all-or-none inert pattern: absent `FMP_API_KEY` never crashes boot, it just makes every call
 * fail with `SourceDownError`.
 */
@Injectable()
export class FmpHttpClient {
  private readonly maxRetries: number;
  private readonly backoffBaseMs: number;
  private readonly timeoutMs: number;
  private readonly apiKey: string | undefined;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.maxRetries = this.configService.get<number>('FMP_CLIENT_MAX_RETRIES', 3);
    this.backoffBaseMs = this.configService.get<number>('FMP_CLIENT_BACKOFF_BASE_MS', 1000);
    this.timeoutMs = this.configService.get<number>('FMP_CLIENT_TIMEOUT_MS', 10_000);
    this.apiKey = this.configService.get<string>('FMP_API_KEY', '') || undefined;
  }

  async get<T>(
    path: string,
    params: Record<string, string | number>,
    ticker: string,
    baseUrl: string = FMP_BASE_URL,
  ): Promise<T> {
    if (!this.apiKey) {
      throw new SourceDownError(FMP_SOURCE_ID, new Error('FMP_API_KEY is not configured.'));
    }

    return this.getWithRetry<T>(path, params, ticker, baseUrl, 0);
  }

  private buildUrl(baseUrl: string, path: string, params: Record<string, string | number>): string {
    const query = new URLSearchParams({
      ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
      apikey: this.apiKey ?? '',
    });
    return `${baseUrl}${path}?${query.toString()}`;
  }

  private async getWithRetry<T>(
    path: string,
    params: Record<string, string | number>,
    ticker: string,
    baseUrl: string,
    attempt: number,
  ): Promise<T> {
    const url = this.buildUrl(baseUrl, path, params);

    try {
      const { data } = await firstValueFrom(
        this.httpService.get<T>(url, { timeout: this.timeoutMs }),
      );
      return data;
    } catch (error) {
      const status = getStatus(error);

      if (status === 404) {
        throw new SourceNotFoundError(FMP_SOURCE_ID, ticker);
      }

      // 401/403 are auth/subscription problems (invalid key, plan/tier, legacy endpoint —
      // FMP returns 403 "Legacy Endpoint" for retired APIs). Not retryable, and the cause
      // says so explicitly instead of a generic "down or unconfigured" (F8a).
      if (status === 401 || status === 403) {
        throw new SourceDownError(
          FMP_SOURCE_ID,
          new Error(
            `FMP rejected the request with HTTP ${status} — authentication/subscription problem ` +
              '(check FMP_API_KEY, the plan tier, and that the endpoint is not a retired legacy one).',
          ),
        );
      }

      const isRetryable = status === 429 || status === undefined || status >= 500;

      if (isRetryable) {
        if (attempt >= this.maxRetries) {
          if (status === 429) {
            throw new SourceRateLimitedError(FMP_SOURCE_ID);
          }
          throw new SourceDownError(FMP_SOURCE_ID, error);
        }

        await this.sleep(this.exponentialBackoffMs(attempt));
        return this.getWithRetry<T>(path, params, ticker, baseUrl, attempt + 1);
      }

      throw new SourceDownError(FMP_SOURCE_ID, error);
    }
  }

  private exponentialBackoffMs(attempt: number): number {
    return Math.round(this.backoffBaseMs * Math.pow(2, attempt));
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
