/**
 * Unit tests for SapOnPremiseAdapter.
 *
 * TDD — this spec was written BEFORE the implementation (red phase).
 * The test MUST FAIL when the adapter does not exist and PASS after it is created.
 *
 * Behaviours under test:
 *   (a) getAuthorizationHeader() returns 'Basic <base64(username:password)>'.
 *   (b) invalidate() resolves as a no-op (no cache interaction — Basic auth has no token cache).
 *   (c) getBaseUrl() returns SAP_CONNECTION_BASE_URL when configured.
 *   (d) Inert: all on-prem vars absent → onModuleInit resolves without throwing; then
 *       getAuthorizationHeader() and getBaseUrl() throw InternalServerErrorException.
 *   (e) Fail-fast: partial config (some present, some absent) → onModuleInit throws.
 */

import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { SapOnPremiseAdapter } from './sap-on-premise.adapter.js';

const USERNAME = 'sap-technical-user';
const PASSWORD = 'sap-outbound-secret';
const BASE_URL = 'https://10.0.0.1:8443/sap/opu/odata/sap';

/**
 * Builds a mock ConfigService for the on-premise adapter.
 * Pass `null` for a key to simulate a missing env var.
 */
const buildConfigService = (overrides: Record<string, string | null> = {}) => {
  const configMap: Record<string, string> = {
    SAP_CONNECTION_USERNAME: USERNAME,
    SAP_CONNECTION_PASSWORD: PASSWORD,
    SAP_CONNECTION_BASE_URL: BASE_URL,
    // Default: SAP_CONNECTION_TYPE selects on-premise so this adapter is active.
    SAP_CONNECTION_TYPE: 'on-premise',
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

/** Helper: override that sets SAP_CONNECTION_TYPE explicitly. */
const buildConfigServiceWithType = (
  type: string | null,
  overrides: Record<string, string | null> = {},
) => buildConfigService({ SAP_CONNECTION_TYPE: type, ...overrides });

describe('SapOnPremiseAdapter', () => {
  let adapter: SapOnPremiseAdapter;

  const createModule = async (
    configOverridesOrService:
      | Record<string, string | null>
      | ReturnType<typeof buildConfigService> = {},
  ) => {
    // Accept either a plain overrides map or a pre-built config service object.
    const configService =
      typeof (configOverridesOrService as ReturnType<typeof buildConfigService>).get === 'function'
        ? configOverridesOrService
        : buildConfigService(configOverridesOrService as Record<string, string | null>);

    const moduleRef = await Test.createTestingModule({
      providers: [SapOnPremiseAdapter, { provide: ConfigService, useValue: configService }],
    }).compile();

    return moduleRef;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await createModule();
    adapter = moduleRef.get(SapOnPremiseAdapter);
    // Fully-configured by default → enable the adapter so public-method tests run.
    await adapter.onModuleInit();
  });

  describe('onModuleInit()', () => {
    it('(e) throws if SAP_CONNECTION_USERNAME is missing (partial config)', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_USERNAME: null });
      const adapterWithMissingConfig = moduleRef.get(SapOnPremiseAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('(e) throws if SAP_CONNECTION_PASSWORD is missing (partial config)', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_PASSWORD: null });
      const adapterWithMissingConfig = moduleRef.get(SapOnPremiseAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('(e) throws if SAP_CONNECTION_BASE_URL is missing (partial config)', async () => {
      const moduleRef = await createModule({ SAP_CONNECTION_BASE_URL: null });
      const adapterWithMissingConfig = moduleRef.get(SapOnPremiseAdapter);
      await expect(adapterWithMissingConfig.onModuleInit()).rejects.toThrow();
    });

    it('resolves without error when all config keys are present', async () => {
      await expect(adapter.onModuleInit()).resolves.not.toThrow();
    });

    it('(d) stays inert (no throw) when ALL SAP_CONNECTION on-prem vars are absent', async () => {
      const moduleRef = await createModule({
        SAP_CONNECTION_USERNAME: null,
        SAP_CONNECTION_PASSWORD: null,
        SAP_CONNECTION_BASE_URL: null,
      });
      const inertAdapter = moduleRef.get(SapOnPremiseAdapter);

      // Boot must NOT crash when SAP on-prem is simply not configured.
      await expect(inertAdapter.onModuleInit()).resolves.not.toThrow();

      // But USING the disabled adapter must fail with a clear error.
      expect(() => inertAdapter.getBaseUrl()).toThrow(InternalServerErrorException);
      await expect(inertAdapter.getAuthorizationHeader()).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    // -------------------------------------------------------------------------
    // Type-gate: when SAP_CONNECTION_TYPE selects a DIFFERENT adapter, this
    // adapter must stay inert without inspecting its own vars (D3 / Phase C).
    // -------------------------------------------------------------------------

    it('(type-gate) stays inert and does NOT throw when SAP_CONNECTION_TYPE=public-cloud, even if BASE_URL is set', async () => {
      const moduleRef = await createModule(
        buildConfigServiceWithType('public-cloud', {
          // BASE_URL is shared and would normally count as "present" — but this adapter
          // should not inspect its own vars when it is not the selected type.
        }),
      );
      const nonSelectedAdapter = moduleRef.get(SapOnPremiseAdapter);

      // Boot must NOT crash — this is the non-selected adapter running inert.
      await expect(nonSelectedAdapter.onModuleInit()).resolves.not.toThrow();

      // And the inert adapter must refuse to serve requests.
      expect(() => nonSelectedAdapter.getBaseUrl()).toThrow(InternalServerErrorException);
      await expect(nonSelectedAdapter.getAuthorizationHeader()).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('(type-gate) stays inert when SAP_CONNECTION_TYPE is unset (default = public-cloud)', async () => {
      // No SAP_CONNECTION_TYPE → default public-cloud → on-premise is NOT selected.
      const moduleRef = await createModule(buildConfigServiceWithType(null));
      const nonSelectedAdapter = moduleRef.get(SapOnPremiseAdapter);

      await expect(nonSelectedAdapter.onModuleInit()).resolves.not.toThrow();
      expect(() => nonSelectedAdapter.getBaseUrl()).toThrow(InternalServerErrorException);
    });

    it('(type-gate) is active when SAP_CONNECTION_TYPE=on-premise', async () => {
      // Explicitly set to on-premise → this adapter is selected → configured=true.
      const moduleRef = await createModule(buildConfigServiceWithType('on-premise'));
      const selectedAdapter = moduleRef.get(SapOnPremiseAdapter);
      await expect(selectedAdapter.onModuleInit()).resolves.not.toThrow();
      expect(selectedAdapter.getBaseUrl()).toBe(BASE_URL);
    });
  });

  describe('getBaseUrl()', () => {
    it('(c) returns the SAP_CONNECTION_BASE_URL from config', () => {
      expect(adapter.getBaseUrl()).toBe(BASE_URL);
    });
  });

  describe('getAuthorizationHeader()', () => {
    it('(a) returns "Basic <base64(username:password)>" with exact base64 encoding', async () => {
      const expectedBase64 = Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64');
      const expectedHeader = `Basic ${expectedBase64}`;

      const header = await adapter.getAuthorizationHeader();

      expect(header).toBe(expectedHeader);
    });

    it('(a) base64-encodes username and password in "username:password" format', async () => {
      const header = await adapter.getAuthorizationHeader();

      // Decode and verify the format — no Bearer prefix, no extra space.
      const base64Part = header.replace('Basic ', '');
      const decoded = Buffer.from(base64Part, 'base64').toString('utf-8');
      expect(decoded).toBe(`${USERNAME}:${PASSWORD}`);
    });
  });

  describe('invalidate()', () => {
    it('(b) resolves as a no-op — basic auth has no cached token to clear', async () => {
      // Must resolve without throwing and return void.
      await expect(adapter.invalidate()).resolves.toBeUndefined();
    });
  });
});
