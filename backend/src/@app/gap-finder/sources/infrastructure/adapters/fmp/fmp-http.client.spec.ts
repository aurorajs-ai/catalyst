import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AxiosError } from 'axios';
import { of, throwError } from 'rxjs';
import { FmpHttpClient } from './fmp-http.client';

const buildConfigService = (overrides: Record<string, string | number> = {}) => {
  const defaults: Record<string, string | number> = {
    FMP_API_KEY: 'test-key',
    FMP_CLIENT_MAX_RETRIES: 3,
    FMP_CLIENT_BACKOFF_BASE_MS: 100,
    FMP_CLIENT_TIMEOUT_MS: 5000,
    ...overrides,
  };
  return {
    get: (key: string, defaultValue?: unknown) => defaults[key] ?? defaultValue,
  };
};

const buildAxiosError = (status: number): AxiosError => {
  const err = new AxiosError(`HTTP ${status}`);
  err.response = { status, data: {} } as never;
  return err;
};

async function buildClient(configOverrides: Record<string, string | number> = {}) {
  const httpService = { get: jest.fn() };
  const moduleRef = await Test.createTestingModule({
    providers: [
      FmpHttpClient,
      { provide: HttpService, useValue: httpService },
      { provide: ConfigService, useValue: buildConfigService(configOverrides) },
    ],
  }).compile();

  return { client: moduleRef.get(FmpHttpClient), httpService };
}

describe('FmpHttpClient', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('sends the apikey and an explicit timeout on every GET', async () => {
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(of({ data: [{ symbol: 'AAPL' }] }));

    await client.get('/profile/AAPL', {}, 'AAPL');

    const [url, config] = httpService.get.mock.calls[0];
    expect(url).toContain('apikey=test-key');
    expect(config.timeout).toBe(5000);
  });

  it('retries with exponential backoff on 429 and succeeds within the retry budget', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient();
    httpService.get
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(of({ data: [{ symbol: 'AAPL' }] }));

    const promise = client.get('/profile/AAPL', {}, 'AAPL');
    const assertion = expect(promise).resolves.toEqual([{ symbol: 'AAPL' }]);
    await jest.runAllTimersAsync();
    await assertion;

    expect(httpService.get).toHaveBeenCalledTimes(3);
  });

  it('the delays GROW exponentially — base 100ms: 100 then 200, never constant (F3, spec scenario)', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient(); // FMP_CLIENT_BACKOFF_BASE_MS = 100
    httpService.get
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(of({ data: [{ symbol: 'AAPL' }] }));

    const promise = client.get('/profile/AAPL', {}, 'AAPL');
    const assertion = expect(promise).resolves.toEqual([{ symbol: 'AAPL' }]);

    // Attempt 1 fires immediately.
    expect(httpService.get).toHaveBeenCalledTimes(1);

    // First backoff = base × 2^0 = 100ms: at 99ms nothing, at 100ms the retry fires.
    await jest.advanceTimersByTimeAsync(99);
    expect(httpService.get).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(httpService.get).toHaveBeenCalledTimes(2);

    // Second backoff = base × 2^1 = 200ms: a CONSTANT backoff would fire again at +100ms.
    await jest.advanceTimersByTimeAsync(199);
    expect(httpService.get).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(httpService.get).toHaveBeenCalledTimes(3);

    await assertion;
  });

  it('throws SourceRateLimitedError once the 429 retry budget is exhausted', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(429)));

    const promise = client.get('/profile/AAPL', {}, 'AAPL');
    const assertion = expect(promise).rejects.toBeInstanceOf(SourceRateLimitedError);
    await jest.runAllTimersAsync();
    await assertion;

    // maxRetries=3 + 1 initial attempt = 4 calls total
    expect(httpService.get).toHaveBeenCalledTimes(4);
  });

  it('maps 401/403 to SourceDownError with an auth/subscription cause — not a generic "down" (F8a; real case: 403 Legacy Endpoint)', async () => {
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(403)));

    const promise = client.get('/profile/AAPL', {}, 'AAPL');
    await expect(promise).rejects.toBeInstanceOf(SourceDownError);
    await promise.catch((error: SourceDownError) => {
      expect(String((error.cause as Error).message)).toMatch(/auth|subscription/i);
      expect(String((error.cause as Error).message)).toContain('403');
    });
    // Auth failures are NOT retryable — a second call would burn the rate limit for nothing.
    expect(httpService.get).toHaveBeenCalledTimes(1);
  });

  it('throws SourceNotFoundError on a 404', async () => {
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(404)));

    await expect(client.get('/profile/UNKNOWN', {}, 'UNKNOWN')).rejects.toBeInstanceOf(
      SourceNotFoundError,
    );
  });

  it('throws SourceDownError when 5xx errors exhaust the retry budget', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(503)));

    const promise = client.get('/profile/AAPL', {}, 'AAPL');
    const assertion = expect(promise).rejects.toBeInstanceOf(SourceDownError);
    await jest.runAllTimersAsync();
    await assertion;
  });

  it('throws SourceDownError immediately, without any HTTP call, when FMP_API_KEY is absent', async () => {
    const { client, httpService } = await buildClient({ FMP_API_KEY: '' });

    await expect(client.get('/profile/AAPL', {}, 'AAPL')).rejects.toBeInstanceOf(SourceDownError);
    expect(httpService.get).not.toHaveBeenCalled();
  });
});
