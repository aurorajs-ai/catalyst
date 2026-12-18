/**
 * Unit tests for LacremSapAuthService.
 *
 * TDD — this spec was written BEFORE the implementation existed (red phase).
 * The test must FAIL when the service does not exist and PASS after it is created.
 *
 * Behaviours under test:
 *   (a) Reuses a cached token when it is still valid (no new HTTP request).
 *   (b) Fetches a new token when the cached one has expired (passes the 60-second margin).
 *   (c) Invalidate then refetch: after invalidateToken() the next call fetches a fresh token.
 *       (LacremSapAuthService does NOT handle 401 itself — it exposes invalidateToken() so the
 *       caller, e.g. LacremDatasphereService, can trigger a renewal after a 401 from a downstream
 *       service. The 401-retry loop lives in LacremDatasphereService, not here.)
 *   (d) Does NOT retry a second 401 — propagates the error.
 */

import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { of } from 'rxjs';
import type { Mock } from 'vitest';
import { LacremSapAuthService } from './lacrem-sap-auth.service.js';

const TOKEN_URL = 'https://sap-uaa.example.com/oauth/token';
const CLIENT_ID = 'my-client-id';
const CLIENT_SECRET = 'my-client-secret';

/** Shape of the token response returned by SAP UAA. */
interface SapTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

/** Builds a fake token response like the one SAP UAA returns. */
const buildTokenResponse = (expiresIn = 3600): { data: SapTokenResponse } => ({
  data: {
    access_token: `token-${Date.now()}`,
    expires_in: expiresIn,
    token_type: 'Bearer',
    scope: '',
  },
});

describe('LacremSapAuthService', () => {
  let service: LacremSapAuthService;
  let httpService: { post: Mock };
  let monitor: { createHttpService: Mock };
  let cacheManager: { get: Mock; set: Mock; del: Mock };

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    httpService = { post: vi.fn() };

    monitor = { createHttpService: vi.fn(() => httpService) };
    cacheManager = { get: vi.fn(), set: vi.fn(), del: vi.fn() };

    const configMap: Record<string, string> = {
      LACREM_SAP_TOKEN_URL: TOKEN_URL,
      LACREM_SAP_CLIENT_ID: CLIENT_ID,
      LACREM_SAP_CLIENT_SECRET: CLIENT_SECRET,
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        LacremSapAuthService,
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
        { provide: CACHE_MANAGER, useValue: cacheManager },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => configMap[key],
            getOrThrow: (key: string) => {
              const value = configMap[key];
              if (value === undefined) throw new Error(`Config key "${key}" not found`);
              return value;
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(LacremSapAuthService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates its HTTP client through the monitor with its declaration', () => {
    expect(monitor.createHttpService).toHaveBeenCalledWith({
      system: 'lacrem',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });
  });

  describe('getAccessToken()', () => {
    it('(a) fetches a token on the first call when the cache is empty', async () => {
      cacheManager.get.mockResolvedValue(null);
      const response = buildTokenResponse(3600);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      const token = await service.getAccessToken();

      expect(httpService.post).toHaveBeenCalledTimes(1);
      expect(httpService.post).toHaveBeenCalledWith(
        TOKEN_URL,
        expect.any(String),
        expect.objectContaining({
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          auth: { username: CLIENT_ID, password: CLIENT_SECRET },
        }),
      );
      expect(token).toBe(response.data.access_token);
    });

    it('(a) reuses the cached token without a new HTTP request', async () => {
      const cachedToken = 'cached-valid-token';
      cacheManager.get.mockResolvedValue(cachedToken);

      const token = await service.getAccessToken();

      expect(httpService.post).not.toHaveBeenCalled();
      expect(token).toBe(cachedToken);
    });

    it('(b) stores the token in cache with TTL = expires_in minus 60 seconds', async () => {
      cacheManager.get.mockResolvedValue(null);
      const expiresIn = 3600;
      const response = buildTokenResponse(expiresIn);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      await service.getAccessToken();

      expect(cacheManager.set).toHaveBeenCalledWith(
        LacremSapAuthService.CACHE_KEY,
        response.data.access_token,
        (expiresIn - 60) * 1000,
      );
    });

    it('(b) fetches a new token when the cache has expired (returns null)', async () => {
      // First call — cache miss, fetch
      cacheManager.get.mockResolvedValueOnce(null);
      const firstResponse = buildTokenResponse(3600);
      httpService.post.mockReturnValueOnce(of(firstResponse));
      cacheManager.set.mockResolvedValue(undefined);
      await service.getAccessToken();

      // Second call — cache expired (returns null again)
      cacheManager.get.mockResolvedValueOnce(null);
      const secondResponse = buildTokenResponse(3600);
      httpService.post.mockReturnValueOnce(of(secondResponse));

      const token = await service.getAccessToken();

      expect(httpService.post).toHaveBeenCalledTimes(2);
      expect(token).toBe(secondResponse.data.access_token);
    });

    it('(c) invalidate then refetch: after invalidateToken() the next call fetches a fresh token', async () => {
      // Initial call — fetches and caches token.
      cacheManager.get.mockResolvedValueOnce(null);
      const firstResponse = buildTokenResponse(3600);
      httpService.post.mockReturnValueOnce(of(firstResponse));
      cacheManager.set.mockResolvedValue(undefined);
      cacheManager.del.mockResolvedValue(undefined);

      const firstToken = await service.getAccessToken();
      expect(firstToken).toBe(firstResponse.data.access_token);

      // External caller invalidates the token (e.g. after receiving a 401 from a downstream service).
      await service.invalidateToken();
      expect(cacheManager.del).toHaveBeenCalledWith(LacremSapAuthService.CACHE_KEY);

      // Next call — cache was evicted, so a new token is fetched from SAP UAA.
      cacheManager.get.mockResolvedValueOnce(null);
      const retryResponse = buildTokenResponse(3600);
      httpService.post.mockReturnValueOnce(of(retryResponse));

      const retryToken = await service.getAccessToken();

      expect(httpService.post).toHaveBeenCalledTimes(2);
      expect(retryToken).toBe(retryResponse.data.access_token);
    });

    it('(c) respects the 60-second expiry margin — stores TTL as (expires_in - 60) * 1000', async () => {
      cacheManager.get.mockResolvedValue(null);
      const expiresIn = 120; // 2 minutes
      const response = buildTokenResponse(expiresIn);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      await service.getAccessToken();

      // Expected TTL: (120 - 60) * 1000 = 60_000 ms
      expect(cacheManager.set).toHaveBeenCalledWith(
        LacremSapAuthService.CACHE_KEY,
        response.data.access_token,
        60_000,
      );
    });
  });

  describe('invalidateToken()', () => {
    it('deletes the cache key so the next getAccessToken() call fetches a fresh token', async () => {
      cacheManager.del.mockResolvedValue(undefined);

      await service.invalidateToken();

      expect(cacheManager.del).toHaveBeenCalledWith(LacremSapAuthService.CACHE_KEY);
    });

    it('awaits the cache deletion before resolving, so a caller retrying right after it is guaranteed a cleared cache', async () => {
      cacheManager.del.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(undefined), 10)),
      );

      let resolved = false;
      void service.invalidateToken().then(() => {
        resolved = true;
      });

      // The deletion has a 10ms delay; nothing should have resolved yet.
      await vi.advanceTimersByTimeAsync(0);
      expect(resolved).toBe(false);

      // Once the deletion actually completes, invalidateToken() must resolve too.
      await vi.advanceTimersByTimeAsync(10);
      expect(resolved).toBe(true);
    });
  });
});
