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
import { FredHttpClient } from './fred-http.client';

const buildConfigService = (overrides: Record<string, string | number> = {}) => {
  const defaults: Record<string, string | number> = {
    FRED_API_KEY: 'test-key',
    FRED_CLIENT_MAX_RETRIES: 3,
    FRED_CLIENT_BACKOFF_BASE_MS: 100,
    FRED_CLIENT_TIMEOUT_MS: 5000,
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
      FredHttpClient,
      { provide: HttpService, useValue: httpService },
      { provide: ConfigService, useValue: buildConfigService(configOverrides) },
    ],
  }).compile();

  return { client: moduleRef.get(FredHttpClient), httpService };
}

describe('FredHttpClient', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('sends the api_key, file_type=json and an explicit timeout on every GET', async () => {
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(
      of({ data: { observations: [{ date: '2023-09-29', value: '1.0567' }] } }),
    );

    await client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD');

    const [url, config] = httpService.get.mock.calls[0];
    expect(url).toContain('api_key=test-key');
    expect(url).toContain('file_type=json');
    expect(config.timeout).toBe(5000);
  });

  it('retries with exponential backoff on 429 and succeeds within the retry budget', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient();
    const okBody = { observations: [{ date: '2023-09-29', value: '1.0567' }] };
    httpService.get
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(of({ data: okBody }));

    const promise = client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD');
    const assertion = expect(promise).resolves.toEqual(okBody);
    await jest.runAllTimersAsync();
    await assertion;

    expect(httpService.get).toHaveBeenCalledTimes(3);
  });

  it('the delays GROW exponentially — base 100ms: 100 then 200, never constant', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient();
    const okBody = { observations: [] };
    httpService.get
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
      .mockReturnValueOnce(of({ data: okBody }));

    const promise = client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD');
    const assertion = expect(promise).resolves.toEqual(okBody);

    expect(httpService.get).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(99);
    expect(httpService.get).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(httpService.get).toHaveBeenCalledTimes(2);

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

    const promise = client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD');
    const assertion = expect(promise).rejects.toBeInstanceOf(SourceRateLimitedError);
    await jest.runAllTimersAsync();
    await assertion;

    expect(httpService.get).toHaveBeenCalledTimes(4);
  });

  it('maps 401/403 to SourceDownError with an auth/parameter cause — not retried', async () => {
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(403)));

    const promise = client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD');
    await expect(promise).rejects.toBeInstanceOf(SourceDownError);
    await promise.catch((error: SourceDownError) => {
      expect(String((error.cause as Error).message)).toMatch(/auth|parameter/i);
      expect(String((error.cause as Error).message)).toContain('403');
    });
    expect(httpService.get).toHaveBeenCalledTimes(1);
  });

  it('throws SourceNotFoundError on a 404', async () => {
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(404)));

    await expect(
      client.get('/series/observations', { series_id: 'DEXXXUS' }, 'XXX/USD'),
    ).rejects.toBeInstanceOf(SourceNotFoundError);
  });

  it('throws SourceDownError when 5xx errors exhaust the retry budget', async () => {
    jest.useFakeTimers();
    const { client, httpService } = await buildClient();
    httpService.get.mockReturnValue(throwError(() => buildAxiosError(503)));

    const promise = client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD');
    const assertion = expect(promise).rejects.toBeInstanceOf(SourceDownError);
    await jest.runAllTimersAsync();
    await assertion;
  });

  it('throws SourceDownError immediately, without any HTTP call, when FRED_API_KEY is absent', async () => {
    const { client, httpService } = await buildClient({ FRED_API_KEY: '' });

    await expect(
      client.get('/series/observations', { series_id: 'DEXUSEU' }, 'EUR/USD'),
    ).rejects.toBeInstanceOf(SourceDownError);
    expect(httpService.get).not.toHaveBeenCalled();
  });
});
