/**
 * Unit tests for SapPublicCloudAdapter.
 *
 * TDD — this spec was written BEFORE the implementation (red phase).
 * The test MUST FAIL when the adapter does not exist and PASS after it is created.
 *
 * Mirror of the NorthwindSapAuthService spec pattern (the proven template for OAuth2 CC + cache).
 *
 * Behaviours under test:
 *   (a) Cached token → getAuthorizationHeader() returns 'Bearer <cached-token>' without calling OAuth2 endpoint.
 *   (b) Absent/expired cache triggers an OAuth2 Client Credentials refresh; returns 'Bearer <new-token>'.
 *   (c) 401 / 403 from the token endpoint throws a normalized error.
 *   (d) Missing config key throws during onModuleInit (fail-fast bootstrap).
 *   (e) invalidate() clears the cached token.
 */

import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AxiosError } from 'axios';
import { of, throwError } from 'rxjs';
import type { Mock } from 'vitest';
import { SapPublicCloudAdapter } from './sap-public-cloud.adapter.js';

const TOKEN_URL = 'https://my-tenant.authentication.eu10.hana.ondemand.com/oauth/token';
const CLIENT_ID = 'sap-client-id';
const CLIENT_SECRET = 'sap-client-secret';
const BASE_URL = 'https://my-tenant.s4hana.cloud.sap';

interface SapTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

const buildTokenResponse = (expiresIn = 3600): { data: SapTokenResponse } => ({
  data: {
    access_token: `bearer-${Date.now()}`,
    expires_in: expiresIn,
    token_type: 'Bearer',
    scope: '',
  },
});

/**
 * Builds a mock ConfigService. Pass `null` for a key to simulate a missing env var
 * (getOrThrow will throw for that key).
 */
const buildConfigService = (overrides: Record<string, string | null> = {}) => {
  const configMap: Record<string, string> = {
    SAP_CONNECTION_TOKEN_URL: TOKEN_URL,
    SAP_CONNECTION_CLIENT_ID: CLIENT_ID,
    SAP_CONNECTION_CLIENT_SECRET: CLIENT_SECRET,
    SAP_CONNECTION_BASE_URL: BASE_URL,
  };

  return {
    get: (key: string) => (key in overrides ? overrides[key] : configMap[key]),
    getOrThrow: (key: string) => {
      if (key in overrides && overrides[key] === null) {
        throw new Error(`Config key "${key}" not found`);
      }
      const value = configMap[key];
      if (value === undefined) throw new Error(`Config key "${key}" not found`);
      return value;
    },
  };
};

/** Helper: override that includes SAP_CONNECTION_TYPE in the config map. */
const buildConfigServiceWithType = (
  type: string | null,
  overrides: Record<string, string | null> = {},
) => buildConfigService({ SAP_CONNECTION_TYPE: type, ...overrides });

describe('SapPublicCloudAdapter', () => {
  let adapter: SapPublicCloudAdapter;
  let httpService: { post: Mock };
  let monitor: { createHttpService: Mock };
  let cacheManager: { get: Mock; set: Mock; del: Mock };

  const createModule = async (
    configOverridesOrService:
      Record<string, string | null> | ReturnType<typeof buildConfigService> = {},
  ) => {
    httpService = { post: vi.fn() };
    monitor = { createHttpService: vi.fn(() => httpService) };
    cacheManager = { get: vi.fn(), set: vi.fn(), del: vi.fn() };

    // Accept either a plain overrides map or a pre-built config service object.
    const configService =
      typeof (configOverridesOrService as ReturnType<typeof buildConfigService>).get === 'function'
        ? configOverridesOrService
        : buildConfigService(configOverridesOrService as Record<string, string | null>);

    const moduleRef = await Test.createTestingModule({
      providers: [
        SapPublicCloudAdapter,
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
        { provide: CACHE_MANAGER, useValue: cacheManager },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    return moduleRef;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await createModule();
    adapter = moduleRef.get(SapPublicCloudAdapter);
    // Fully-configured by default → enable the adapter so getAuthorizationHeader/getBaseUrl tests run.
    await adapter.onModuleInit();
  });

  it('creates its HTTP client through the monitor with its declaration', () => {
    expect(monitor.createHttpService).toHaveBeenCalledWith({
      system: 'sap',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });
  });

  describe('onModuleInit()', () => {
    it('(d) throws if SAP_CONNECTION_TOKEN_URL is missing', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_TOKEN_URL: null });
      const adapterWithMissingConfig = moduleRef.get(SapPublicCloudAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('(d) throws if SAP_CONNECTION_CLIENT_ID is missing', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_CLIENT_ID: null });
      const adapterWithMissingConfig = moduleRef.get(SapPublicCloudAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('(d) throws if SAP_CONNECTION_CLIENT_SECRET is missing', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_CLIENT_SECRET: null });
      const adapterWithMissingConfig = moduleRef.get(SapPublicCloudAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('(d) throws if SAP_CONNECTION_BASE_URL is missing', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_BASE_URL: null });
      const adapterWithMissingConfig = moduleRef.get(SapPublicCloudAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('resolves without error when all config keys are present', async () => {
      await expect(adapter.onModuleInit()).resolves.not.toThrow();
    });

    // -------------------------------------------------------------------------
    // Type-gate: when SAP_CONNECTION_TYPE selects a DIFFERENT adapter, this
    // adapter must stay inert without inspecting its own vars (D3 / Phase C).
    // -------------------------------------------------------------------------

    it('(type-gate) stays inert and does NOT throw when SAP_CONNECTION_TYPE=on-premise, even if BASE_URL is set', async () => {
      const moduleRef = await createModule(
        buildConfigServiceWithType('on-premise', {
          // BASE_URL is shared and would normally be "present" — but this adapter
          // should not even inspect its vars when it is not the selected type.
        }),
      );
      const nonSelectedAdapter = moduleRef.get(SapPublicCloudAdapter);

      // Boot must NOT crash — this is the non-selected adapter running inert.
      await expect(nonSelectedAdapter.onModuleInit()).resolves.not.toThrow();

      // And the inert adapter must refuse to serve requests.
      expect(() => nonSelectedAdapter.getBaseUrl()).toThrow(InternalServerErrorException);
      await expect(nonSelectedAdapter.getAuthorizationHeader()).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('(type-gate) is active (selected type) when SAP_CONNECTION_TYPE=public-cloud', async () => {
      const moduleRef = await createModule(buildConfigServiceWithType('public-cloud'));
      const selectedAdapter = moduleRef.get(SapPublicCloudAdapter);
      // Running onModuleInit with all vars present + correct type → configured=true.
      await expect(selectedAdapter.onModuleInit()).resolves.not.toThrow();
      // Should serve requests normally.
      expect(selectedAdapter.getBaseUrl()).toBe(BASE_URL);
    });

    it('(type-gate) is active (selected by default) when SAP_CONNECTION_TYPE is unset', async () => {
      // No SAP_CONNECTION_TYPE key in config → default = public-cloud → this adapter is selected.
      const moduleRef = await createModule(buildConfigServiceWithType(null));
      const selectedAdapter = moduleRef.get(SapPublicCloudAdapter);
      await expect(selectedAdapter.onModuleInit()).resolves.not.toThrow();
      expect(selectedAdapter.getBaseUrl()).toBe(BASE_URL);
    });

    it('stays inert (no throw) when ALL SAP_CONNECTION_* are absent', async () => {
      const moduleRef = await createModule({
        SAP_CONNECTION_TOKEN_URL: null,
        SAP_CONNECTION_CLIENT_ID: null,
        SAP_CONNECTION_CLIENT_SECRET: null,
        SAP_CONNECTION_BASE_URL: null,
      });
      const inertAdapter = moduleRef.get(SapPublicCloudAdapter);

      // Boot must NOT crash when SAP is simply not configured (additive/inert BC).
      await expect(inertAdapter.onModuleInit()).resolves.not.toThrow();

      // But USING the disabled adapter fails with a clear error (this path only runs
      // if something actually tries to call SAP — which won't happen while inert).
      expect(() => inertAdapter.getBaseUrl()).toThrow(InternalServerErrorException);
      await expect(inertAdapter.getAuthorizationHeader()).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getBaseUrl()', () => {
    it('returns the SAP_CONNECTION_BASE_URL from config', () => {
      expect(adapter.getBaseUrl()).toBe(BASE_URL);
    });
  });

  describe('getAuthorizationHeader()', () => {
    it('(a) returns "Bearer <cached-token>" without hitting the OAuth2 endpoint', async () => {
      const cachedToken = 'cached-valid-bearer-token';
      cacheManager.get.mockResolvedValue(cachedToken);

      const header = await adapter.getAuthorizationHeader();

      expect(header).toBe(`Bearer ${cachedToken}`);
      expect(httpService.post).not.toHaveBeenCalled();
    });

    it('(b) fetches a new token from SAP UAA when cache is empty and returns "Bearer <new-token>"', async () => {
      cacheManager.get.mockResolvedValue(null);
      const response = buildTokenResponse(3600);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      const header = await adapter.getAuthorizationHeader();

      expect(httpService.post).toHaveBeenCalledTimes(1);
      expect(httpService.post).toHaveBeenCalledWith(
        TOKEN_URL,
        expect.any(String),
        expect.objectContaining({
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          auth: { username: CLIENT_ID, password: CLIENT_SECRET },
        }),
      );
      expect(header).toBe(`Bearer ${response.data.access_token}`);
    });

    it('(b) caches the token with TTL = (expires_in - 60) * 1000 ms', async () => {
      cacheManager.get.mockResolvedValue(null);
      const expiresIn = 3600;
      const response = buildTokenResponse(expiresIn);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      await adapter.getAuthorizationHeader();

      expect(cacheManager.set).toHaveBeenCalledWith(
        SapPublicCloudAdapter.CACHE_KEY,
        response.data.access_token,
        (expiresIn - 60) * 1000,
      );
    });

    it('(c) throws a normalized error when the token endpoint responds with 401', async () => {
      cacheManager.get.mockResolvedValue(null);

      const axiosError = new AxiosError('Unauthorized', '401');
      axiosError.response = { status: 401, data: { error: 'invalid_client' } } as never;
      httpService.post.mockReturnValue(throwError(() => axiosError));

      await expect(adapter.getAuthorizationHeader()).rejects.toThrow(InternalServerErrorException);
    });

    it('(c) throws a normalized error when the token endpoint responds with 403', async () => {
      cacheManager.get.mockResolvedValue(null);

      const axiosError = new AxiosError('Forbidden', '403');
      axiosError.response = { status: 403, data: { error: 'insufficient_scope' } } as never;
      httpService.post.mockReturnValue(throwError(() => axiosError));

      await expect(adapter.getAuthorizationHeader()).rejects.toThrow(InternalServerErrorException);
    });

    // -------------------------------------------------------------------------
    // F8: TTL floor — tokens with very short expires_in must not produce ≤0 TTL
    // -------------------------------------------------------------------------

    it('(F8) applies a floor of 5000ms when (expires_in - 60) * 1000 would be negative', async () => {
      cacheManager.get.mockResolvedValue(null);
      // expires_in=30 → (30-60)*1000 = -30000 → must be clamped to 5000
      const response = buildTokenResponse(30);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      await adapter.getAuthorizationHeader();

      const [, , ttlArg] = cacheManager.set.mock.calls[0];
      expect(ttlArg).toBe(5000);
    });

    it('(F8) applies a floor of 5000ms when (expires_in - 60) * 1000 is zero', async () => {
      cacheManager.get.mockResolvedValue(null);
      // expires_in=60 → (60-60)*1000 = 0 → must be clamped to 5000
      const response = buildTokenResponse(60);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      await adapter.getAuthorizationHeader();

      const [, , ttlArg] = cacheManager.set.mock.calls[0];
      expect(ttlArg).toBe(5000);
    });

    it('(F8) uses the real TTL when (expires_in - 60) * 1000 exceeds the floor', async () => {
      cacheManager.get.mockResolvedValue(null);
      // expires_in=3600 → (3600-60)*1000 = 3540000 > 5000 → no floor applied
      const response = buildTokenResponse(3600);
      httpService.post.mockReturnValue(of(response));
      cacheManager.set.mockResolvedValue(undefined);

      await adapter.getAuthorizationHeader();

      const [, , ttlArg] = cacheManager.set.mock.calls[0];
      expect(ttlArg).toBe(3540000);
    });
  });

  describe('invalidate()', () => {
    it('(e) clears the cached token from cache manager', async () => {
      cacheManager.del.mockResolvedValue(undefined);

      await adapter.invalidate();

      expect(cacheManager.del).toHaveBeenCalledWith(SapPublicCloudAdapter.CACHE_KEY);
    });
  });
});
