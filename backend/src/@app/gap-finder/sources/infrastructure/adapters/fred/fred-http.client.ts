import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

const FRED_SOURCE_ID = 'fred';
export const FRED_BASE_URL = 'https://api.stlouisfed.org/fred';

function getStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } }).response?.status;
}

/**
 * Internal HTTP client for the FRED adapter — resiliency only (backoff, timeout, typed error
 * mapping), 1:1 clone of `FmpHttpClient`'s pattern. Endpoint knowledge (series ids) stays in
 * `FredAdapter`/`mappers/`; this class never interprets the response body. Absent `FRED_API_KEY`
 * never crashes boot — it just makes every call fail with `SourceDownError` (sap-integration /
 * FMP inert pattern).
 */
@Injectable()
export class FredHttpClient {
  private readonly maxRetries: number;
  private readonly backoffBaseMs: number;
  private readonly timeoutMs: number;
  private readonly apiKey: string | undefined;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.maxRetries = this.configService.get<number>('FRED_CLIENT_MAX_RETRIES', 3);
    this.backoffBaseMs = this.configService.get<number>('FRED_CLIENT_BACKOFF_BASE_MS', 1000);
    this.timeoutMs = this.configService.get<number>('FRED_CLIENT_TIMEOUT_MS', 10_000);
    this.apiKey = this.configService.get<string>('FRED_API_KEY', '') || undefined;
  }

  async get<T>(
    path: string,
    params: Record<string, string | number>,
    pairLabel: string,
    baseUrl: string = FRED_BASE_URL,
  ): Promise<T> {
    if (!this.apiKey) {
      throw new SourceDownError(FRED_SOURCE_ID, new Error('FRED_API_KEY is not configured.'));
    }

    return this.getWithRetry<T>(path, params, pairLabel, baseUrl, 0);
  }

  private buildUrl(baseUrl: string, path: string, params: Record<string, string | number>): string {
    const query = new URLSearchParams({
      ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
      api_key: this.apiKey ?? '',
      file_type: 'json',
    });
    return `${baseUrl}${path}?${query.toString()}`;
  }

  private async getWithRetry<T>(
    path: string,
    params: Record<string, string | number>,
    pairLabel: string,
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
        throw new SourceNotFoundError(FRED_SOURCE_ID, pairLabel);
      }

      // 400/401/403 are auth/parameter problems (bad key, unknown series id) — not retryable.
      if (status === 400 || status === 401 || status === 403) {
        throw new SourceDownError(
          FRED_SOURCE_ID,
          new Error(
            `FRED rejected the request with HTTP ${status} — authentication/parameter problem ` +
              '(check FRED_API_KEY and the series id).',
          ),
        );
      }

      const isRetryable = status === 429 || status === undefined || status >= 500;

      if (isRetryable) {
        if (attempt >= this.maxRetries) {
          if (status === 429) {
            throw new SourceRateLimitedError(FRED_SOURCE_ID);
          }
          throw new SourceDownError(FRED_SOURCE_ID, error);
        }

        await this.sleep(this.exponentialBackoffMs(attempt));
        return this.getWithRetry<T>(path, params, pairLabel, baseUrl, attempt + 1);
      }

      throw new SourceDownError(FRED_SOURCE_ID, error);
    }
  }

  private exponentialBackoffMs(attempt: number): number {
    return Math.round(this.backoffBaseMs * Math.pow(2, attempt));
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
