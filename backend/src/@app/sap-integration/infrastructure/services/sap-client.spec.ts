import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AxiosError } from 'axios';
import { from, of, throwError } from 'rxjs';
import type { Mock } from 'vitest';
import { SAP_CONNECTION_PORT } from '../ports/sap-connection.port.js';
import { SapClient, SapThrottleError, mergeSpecs } from './sap-client.js';

const BASE_URL = 'https://my-tenant.s4hana.cloud.sap';
const AUTH_HEADER = 'Bearer test-bearer-token';

const buildConfigService = (overrides: Record<string, string | number> = {}) => {
  const defaults: Record<string, string | number> = {
    SAP_CLIENT_MAX_RETRIES: 3,
    SAP_CLIENT_BACKOFF_BASE_MS: 100,
    SAP_CLIENT_MAX_CONCURRENCY: 15,
    ...overrides,
  };
  return {
    get: (key: string, defaultValue?: unknown) => defaults[key] ?? defaultValue,
    getOrThrow: (key: string) => {
      if (!(key in defaults)) throw new Error(`Config key "${key}" not found`);
      return defaults[key];
    },
  };
};

const buildConnectionPort = () => ({
  getAuthorizationHeader: vi.fn().mockResolvedValue(AUTH_HEADER),
  getBaseUrl: vi.fn().mockReturnValue(BASE_URL),
  invalidate: vi.fn().mockResolvedValue(undefined),
});

const buildAxiosError = (status: number, body: unknown = {}): AxiosError => {
  const err = new AxiosError(`HTTP ${status}`);
  err.response = { status, data: body } as never;
  return err;
};

describe('SapClient', () => {
  let client: SapClient;
  let httpService: { get: Mock };
  let monitor: { createHttpService: Mock };
  let connectionPort: ReturnType<typeof buildConnectionPort>;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    httpService = { get: vi.fn() };

    monitor = { createHttpService: vi.fn(() => httpService) };
    connectionPort = buildConnectionPort();

    const moduleRef = await Test.createTestingModule({
      providers: [
        SapClient,
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
        { provide: SAP_CONNECTION_PORT, useValue: connectionPort },
        { provide: ConfigService, useValue: buildConfigService() },
      ],
    }).compile();

    client = moduleRef.get(SapClient);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates its HTTP client through the monitor with its declaration', () => {
    expect(monitor.createHttpService).toHaveBeenCalledWith({
      system: 'sap',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });
  });

  describe('fetch() — OData V2 URL construction', () => {
    it('(a) builds the correct OData V2 URL for a single-key entity fetch', async () => {
      const odataV2Response = {
        d: { BusinessPartner: '1000667', BusinessPartnerFullName: 'Acme Corp' },
      };
      httpService.get.mockReturnValue(of({ data: odataV2Response }));

      await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
        odataVersion: 'v2',
      });

      const calledUrl: string = httpService.get.mock.calls[0][0];
      expect(calledUrl).toContain('/API_BUSINESS_PARTNER/A_BusinessPartner(BusinessPartner=');
      expect(calledUrl).toContain("'1000667'");
      expect(calledUrl).toContain('$format=json');
    });

    it('(a-env) unwraps the OData V2 entity envelope and returns the inner entity', async () => {
      const entity = {
        __metadata: { uri: "https://sap/A_BusinessPartner('1000000')", type: 'BusinessPartner' },
        BusinessPartner: '1000000',
        BusinessPartnerFullName: 'Acme Corp',
      };
      httpService.get.mockReturnValue(of({ data: { d: entity } }));

      const result = await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000000' },
        odataVersion: 'v2',
      });

      expect(result).toEqual(entity);
    });

    it('(a-env) returns an OData V4 entity as is: it has no envelope', async () => {
      const entity = { BusinessPartner: '1000000', d: { nested: true } };
      httpService.get.mockReturnValue(of({ data: entity }));

      const result = await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000000' },
        odataVersion: 'v4',
      });

      expect(result).toEqual(entity);
    });

    it('(a) includes $expand and $select when provided', async () => {
      httpService.get.mockReturnValue(of({ data: { d: {} } }));

      await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
        expand: ['to_BusinessPartnerAddress', 'to_BusinessPartnerRole'],
        select: ['BusinessPartner', 'BusinessPartnerFullName'],
        odataVersion: 'v2',
      });

      const calledUrl: string = httpService.get.mock.calls[0][0];
      expect(calledUrl).toContain('$expand=to_BusinessPartnerAddress%2Cto_BusinessPartnerRole');
      expect(calledUrl).toContain('$select=BusinessPartner%2CBusinessPartnerFullName');
    });
  });

  describe('fetch() — key-predicate OData injection hardening', () => {
    it('(a-sec) escapes single-quotes in V2 key values so a quote-bearing key cannot break out of the OData string literal', async () => {
      httpService.get.mockReturnValue(of({ data: { d: {} } }));

      await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: "100'); $top=1--" },
        odataVersion: 'v2',
      });

      const calledUrl: string = httpService.get.mock.calls[0][0];
      // encodeURIComponent does NOT encode single-quote (RFC 3986 leaves it unencoded).
      // The OData fix doubles the quote BEFORE encoding, so the predicate value contains ''
      // (two consecutive single-quotes) in the URL — not a bare closing quote followed by injected text.
      // Confirm the doubled-quote form is present in the URL.
      expect(calledUrl).toContain("BusinessPartner='" + "100''" + ")%3B%20%24top%3D1--'");
      // Confirm the rest of the injection payload is percent-encoded and contained inside the literal,
      // not treated as OData query syntax.
      expect(calledUrl).toContain('%3B'); // ';' encoded — NOT treated as query separator
      expect(calledUrl).toContain('%24top'); // '$top' encoded — NOT treated as OData query option
    });

    it('(b-sec) escapes single-quotes in V4 key values so a quote-bearing key cannot break out of the OData string literal', async () => {
      httpService.get.mockReturnValue(of({ data: {} }));

      await client.fetch({
        service: 'API_SOMETHING',
        entitySet: 'SomeEntity',
        key: { SomeId: "O'Brien" },
        odataVersion: 'v4',
      });

      const calledUrl: string = httpService.get.mock.calls[0][0];
      // "O'Brien" → OData literal escape → "O''Brien" (quote doubled, not percent-encoded by encodeURIComponent)
      // The URL must contain the doubled-quote form inside the predicate.
      expect(calledUrl).toContain("SomeId='O''Brien'");
      // The raw single-quote that would close the OData literal prematurely must not appear
      // as an unescaped boundary: i.e. "O'Brien" (single quote, not doubled) must not be in the URL.
      expect(calledUrl).not.toContain("SomeId='O'Brien'");
    });
  });

  describe('fetch() — OData V4 URL construction', () => {
    it('(b) builds the correct OData V4 URL without $format', async () => {
      httpService.get.mockReturnValue(of({ data: { value: [] } }));

      await client.fetch({
        service: 'API_SOMETHING',
        entitySet: 'SomeEntity',
        key: { SomeId: 'abc-123' },
        odataVersion: 'v4',
      });

      const calledUrl: string = httpService.get.mock.calls[0][0];
      expect(calledUrl).toContain('/API_SOMETHING/SomeEntity(');
      expect(calledUrl).not.toContain('$format');
    });
  });

  describe('fetch() — OData error normalization', () => {
    it('(c) throws a normalized error when SAP returns an OData V2 error body', async () => {
      const odataErrorBody = {
        error: {
          code: 'DATA_NOT_FOUND',
          message: { lang: 'en', value: 'Entity not found' },
        },
      };
      httpService.get.mockReturnValue(throwError(() => buildAxiosError(404, odataErrorBody)));

      await expect(
        client.fetch({
          service: 'API_BUSINESS_PARTNER',
          entitySet: 'A_BusinessPartner',
          key: { BusinessPartner: 'MISSING' },
        }),
      ).rejects.toMatchObject({ message: expect.stringContaining('Entity not found') });
    });

    it('(c) throws a normalized error when SAP returns an OData V4 error body', async () => {
      const odataV4ErrorBody = {
        error: {
          code: 'ENTITY_NOT_FOUND',
          message: 'The entity was not found',
        },
      };
      httpService.get.mockReturnValue(throwError(() => buildAxiosError(404, odataV4ErrorBody)));

      await expect(
        client.fetch({
          service: 'API_SOMETHING',
          entitySet: 'SomeEntity',
          key: { SomeId: 'MISSING' },
          odataVersion: 'v4',
        }),
      ).rejects.toMatchObject({ message: expect.stringContaining('The entity was not found') });
    });
  });

  describe('fetch() — 401 invalidation & retry (F7)', () => {
    it('(F7) on a 401 response: calls invalidate() then retries once and returns the result', async () => {
      const freshHeader = 'Bearer fresh-bearer-token';
      const successData = { d: { BusinessPartner: '1000667' } };

      // First call returns 401, second call succeeds
      httpService.get
        .mockReturnValueOnce(throwError(() => buildAxiosError(401)))
        .mockReturnValueOnce(of({ data: successData }));

      // After invalidate(), getAuthorizationHeader returns a new header
      connectionPort.getAuthorizationHeader
        .mockResolvedValueOnce(AUTH_HEADER) // first attempt — stale
        .mockResolvedValueOnce(freshHeader); // retry — fresh

      const result = await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      expect(connectionPort.invalidate).toHaveBeenCalledTimes(1);
      expect(httpService.get).toHaveBeenCalledTimes(2);
      // Second GET must carry the fresh Authorization header directly from the port
      const secondCallHeaders = httpService.get.mock.calls[1][1].headers;
      expect(secondCallHeaders.Authorization).toBe(freshHeader);
      expect(result).toEqual(successData.d);
    });

    it('(F7) on a second 401 after the retry: does NOT call invalidate() again — error propagates', async () => {
      httpService.get.mockReturnValue(throwError(() => buildAxiosError(401)));

      await expect(
        client.fetch({
          service: 'API_BUSINESS_PARTNER',
          entitySet: 'A_BusinessPartner',
          key: { BusinessPartner: '1000667' },
        }),
      ).rejects.toBeDefined();

      // invalidate() called exactly once (for the first 401), not on the second
      expect(connectionPort.invalidate).toHaveBeenCalledTimes(1);
      expect(httpService.get).toHaveBeenCalledTimes(2);
    });

    it('(F7) the Authorization header sent on each request comes verbatim from getAuthorizationHeader() — no hardcoded "Bearer" in SapClient', async () => {
      // The port returns a full header value; SapClient must forward it as-is.
      const expectedHeader = AUTH_HEADER;
      httpService.get.mockReturnValue(of({ data: {} }));

      await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      const firstCallHeaders = httpService.get.mock.calls[0][1].headers;
      expect(firstCallHeaders.Authorization).toBe(expectedHeader);
      // getAuthorizationHeader was called once (not getToken)
      expect(connectionPort.getAuthorizationHeader).toHaveBeenCalledTimes(1);
    });
  });

  describe('fetch() — 429 backoff & retry', () => {
    it('(d) retries after a 429 and returns the result on the second attempt', async () => {
      const successData = { d: { BusinessPartner: '1000667' } };
      httpService.get
        .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
        .mockReturnValueOnce(of({ data: successData }));

      // Start the fetch and advance fake timers to fire the backoff delay
      const fetchPromise = client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      // Attach assertion BEFORE advancing timers so the rejection/resolution is captured
      const resultPromise = fetchPromise.then((r) => r);
      await vi.runAllTimersAsync();
      const result = await resultPromise;

      expect(httpService.get).toHaveBeenCalledTimes(2);
      expect(result).toEqual(successData.d);
    });

    it('(e) throws a SapThrottleError after all retries are exhausted with 429', async () => {
      httpService.get.mockReturnValue(throwError(() => buildAxiosError(429)));

      const fetchPromise = client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      // Attach the rejection handler BEFORE advancing timers to avoid unhandled rejection
      const assertion = expect(fetchPromise).rejects.toBeInstanceOf(SapThrottleError);
      await vi.runAllTimersAsync();
      await assertion;

      // maxRetries=3 + 1 initial = 4 total calls
      expect(httpService.get).toHaveBeenCalledTimes(4);
    });
  });

  // ---------------------------------------------------------------------------
  // SAP_CONNECTION_INSECURE_TLS — opt-in TLS cert verification bypass
  // ---------------------------------------------------------------------------

  describe('fetch() — SAP_CONNECTION_INSECURE_TLS', () => {
    it('(tls-a) when SAP_CONNECTION_INSECURE_TLS=true: the axios GET config carries an httpsAgent with rejectUnauthorized=false', async () => {
      httpService.get.mockReturnValue(of({ data: { d: {} } }));

      const insecureConfigService = buildConfigService({ SAP_CONNECTION_INSECURE_TLS: 'true' });
      const moduleRef = await Test.createTestingModule({
        providers: [
          SapClient,
          { provide: AUDITING_HTTP_MONITOR, useValue: { createHttpService: () => httpService } },
          { provide: SAP_CONNECTION_PORT, useValue: connectionPort },
          { provide: ConfigService, useValue: insecureConfigService },
        ],
      }).compile();
      const insecureClient = moduleRef.get(SapClient);

      await insecureClient.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      const callConfig = httpService.get.mock.calls[0][1];
      expect(callConfig.httpsAgent).toBeDefined();
      expect(callConfig.httpsAgent.options.rejectUnauthorized).toBe(false);
    });

    it('(tls-b) when SAP_CONNECTION_INSECURE_TLS is unset (default): the axios GET config has no httpsAgent — default TLS verification preserved', async () => {
      // Uses the default httpService / client (no insecure flag)
      httpService.get.mockReturnValue(of({ data: { d: {} } }));

      await client.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      const callConfig = httpService.get.mock.calls[0][1];
      expect(callConfig.httpsAgent).toBeUndefined();
    });

    it('(tls-c) when SAP_CONNECTION_INSECURE_TLS=false: the axios GET config has no httpsAgent — default TLS verification preserved', async () => {
      httpService.get.mockReturnValue(of({ data: { d: {} } }));

      const secureConfigService = buildConfigService({ SAP_CONNECTION_INSECURE_TLS: 'false' });
      const moduleRef = await Test.createTestingModule({
        providers: [
          SapClient,
          { provide: AUDITING_HTTP_MONITOR, useValue: { createHttpService: () => httpService } },
          { provide: SAP_CONNECTION_PORT, useValue: connectionPort },
          { provide: ConfigService, useValue: secureConfigService },
        ],
      }).compile();
      const secureClient = moduleRef.get(SapClient);

      await secureClient.fetch({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
      });

      const callConfig = httpService.get.mock.calls[0][1];
      expect(callConfig.httpsAgent).toBeUndefined();
    });
  });
});

describe('SapClient.fetchCollection()', () => {
  let client: SapClient;
  let httpService: { get: Mock };
  let connectionPort: ReturnType<typeof buildConnectionPort>;

  beforeEach(async () => {
    vi.clearAllMocks();

    httpService = { get: vi.fn() };
    connectionPort = buildConnectionPort();

    const moduleRef = await Test.createTestingModule({
      providers: [
        SapClient,
        { provide: AUDITING_HTTP_MONITOR, useValue: { createHttpService: () => httpService } },
        { provide: SAP_CONNECTION_PORT, useValue: connectionPort },
        { provide: ConfigService, useValue: buildConfigService() },
      ],
    }).compile();

    client = moduleRef.get(SapClient);
  });

  it('(col-a) URL contains unencoded $top, $skip, $format=json and no percent-encoded dollar signs', async () => {
    httpService.get.mockReturnValue(of({ data: { d: { results: [] } } }));

    await client.fetchCollection({
      service: 'API_BUSINESS_PARTNER',
      entitySet: 'A_BusinessPartner',
      top: 200,
      skip: 400,
      odataVersion: 'v2',
    });

    const calledUrl: string = httpService.get.mock.calls[0][0];
    expect(calledUrl).toContain('$top=200');
    expect(calledUrl).toContain('$skip=400');
    expect(calledUrl).toContain('$format=json');
    // URLSearchParams would produce %24top — confirm that is NOT present
    expect(calledUrl).not.toContain('%24');
  });

  it('(col-b) returns d.results array from an OData V2 collection envelope', async () => {
    const records = [{ BusinessPartner: 'BP-1' }, { BusinessPartner: 'BP-2' }];
    httpService.get.mockReturnValue(of({ data: { d: { results: records } } }));

    const result = await client.fetchCollection({
      service: 'API_BUSINESS_PARTNER',
      entitySet: 'A_BusinessPartner',
      odataVersion: 'v2',
    });

    expect(result).toEqual(records);
  });

  it('(col-c) returns value array from an OData V4 collection envelope', async () => {
    const records = [{ Id: 'x' }];
    httpService.get.mockReturnValue(of({ data: { value: records } }));

    const result = await client.fetchCollection({
      service: 'API_SOMETHING',
      entitySet: 'SomeEntity',
      odataVersion: 'v4',
    });

    expect(result).toEqual(records);
  });

  it.each([
    ['an empty object', {}],
    ['an HTML page', '<html>login</html>'],
    ['null', null],
    ['a d envelope without results', { d: { Other: 1 } }],
    ['a non-array value', { value: 'x' }],
  ])(
    '(col-d) throws instead of returning an empty page when the 200 body is %s',
    async (_, data) => {
      httpService.get.mockReturnValue(of({ data }));

      await expect(
        client.fetchCollection({
          service: 'API_BUSINESS_PARTNER',
          entitySet: 'A_BusinessPartner',
        }),
      ).rejects.toThrow(/neither d\.results nor value/);
    },
  );

  describe('delta options', () => {
    const filter =
      "LastChangeDate ne null and (LastChangeDate gt datetime'2026-10-08T00:00:00' or " +
      "(LastChangeDate eq datetime'2026-10-08T00:00:00' and BusinessPartner gt 'O''Neil (1)'))";

    it('(col-e) carries $filter, $orderby, $select and $top, and no $skip when none is given', async () => {
      httpService.get.mockReturnValue(of({ data: { d: { results: [] } } }));

      await client.fetchCollection({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        filter,
        orderBy: ['LastChangeDate', 'LastChangeTime', 'BusinessPartner'],
        select: ['BusinessPartner', 'LastChangeDate'],
        top: 500,
      });

      const url: string = httpService.get.mock.calls[0][0];
      expect(url).toBe(
        `${BASE_URL}/API_BUSINESS_PARTNER/A_BusinessPartner?$format=json&$top=500` +
          `&$filter=${encodeURIComponent(filter)}` +
          '&$orderby=LastChangeDate,LastChangeTime,BusinessPartner' +
          '&$select=BusinessPartner%2CLastChangeDate',
      );
      expect(url).not.toContain('$skip');
      expect(url).not.toContain('%24');
    });

    it('(col-f) omits every option the spec does not carry', async () => {
      httpService.get.mockReturnValue(of({ data: { d: { results: [] } } }));

      await client.fetchCollection({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
      });

      expect(httpService.get.mock.calls[0][0]).toBe(
        `${BASE_URL}/API_BUSINESS_PARTNER/A_BusinessPartner?$format=json`,
      );
    });

    it('(col-g) percent-encodes spaces and the characters that would end the filter value', async () => {
      httpService.get.mockReturnValue(of({ data: { d: { results: [] } } }));

      await client.fetchCollection({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        filter: "BusinessPartner eq 'A&$top=1#x'",
      });

      const url: string = httpService.get.mock.calls[0][0];
      const query = url.split('?')[1];
      expect(query).not.toContain(' ');
      expect(query.split('&')).toEqual([
        '$format=json',
        "$filter=BusinessPartner%20eq%20'A%26%24top%3D1%23x'",
      ]);
    });

    it('(col-h) sends $skip only when the spec carries it', async () => {
      httpService.get.mockReturnValue(of({ data: { d: { results: [] } } }));

      await client.fetchCollection({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        top: 10,
        skip: 20,
      });

      expect(httpService.get.mock.calls[0][0]).toContain('$skip=20');
    });
  });

  describe('shared transport behaviour', () => {
    it('(col-i) retries a 429 with backoff and returns the page of the second attempt', async () => {
      vi.useFakeTimers();
      try {
        const records = [{ BusinessPartner: 'BP-1' }];
        httpService.get
          .mockReturnValueOnce(throwError(() => buildAxiosError(429)))
          .mockReturnValueOnce(of({ data: { d: { results: records } } }));

        const resultPromise = client.fetchCollection({
          service: 'API_BUSINESS_PARTNER',
          entitySet: 'A_BusinessPartner',
        });
        await vi.runAllTimersAsync();

        expect(await resultPromise).toEqual(records);
        expect(httpService.get).toHaveBeenCalledTimes(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('(col-j) throws SapThrottleError once the 429 retries are exhausted', async () => {
      vi.useFakeTimers();
      try {
        httpService.get.mockReturnValue(throwError(() => buildAxiosError(429)));

        const assertion = expect(
          client.fetchCollection({ service: 'S', entitySet: 'E' }),
        ).rejects.toBeInstanceOf(SapThrottleError);
        await vi.runAllTimersAsync();
        await assertion;

        expect(httpService.get).toHaveBeenCalledTimes(4);
      } finally {
        vi.useRealTimers();
      }
    });

    it('(col-k) invalidates the credentials and retries once on a 401', async () => {
      httpService.get
        .mockReturnValueOnce(throwError(() => buildAxiosError(401)))
        .mockReturnValueOnce(of({ data: { value: [{ Id: 'x' }] } }));

      const result = await client.fetchCollection({ service: 'S', entitySet: 'E' });

      expect(connectionPort.invalidate).toHaveBeenCalledTimes(1);
      expect(result).toEqual([{ Id: 'x' }]);
    });

    it('(col-l) counts against the global concurrency limit', async () => {
      const moduleRef = await Test.createTestingModule({
        providers: [
          SapClient,
          { provide: AUDITING_HTTP_MONITOR, useValue: { createHttpService: () => httpService } },
          { provide: SAP_CONNECTION_PORT, useValue: connectionPort },
          {
            provide: ConfigService,
            useValue: buildConfigService({ SAP_CLIENT_MAX_CONCURRENCY: 1 }),
          },
        ],
      }).compile();
      const single = moduleRef.get(SapClient);

      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      httpService.get
        .mockReturnValueOnce(from(gate.then(() => ({ data: { value: [] } }))))
        .mockReturnValueOnce(of({ data: { value: [] } }));

      const first = single.fetchCollection({ service: 'S', entitySet: 'E' });
      const second = single.fetchCollection({ service: 'S', entitySet: 'E' });
      await vi.waitFor(() => expect(httpService.get).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(httpService.get).toHaveBeenCalledTimes(1);

      release();
      await Promise.all([first, second]);
      expect(httpService.get).toHaveBeenCalledTimes(2);
    });
  });
});

describe('mergeSpecs()', () => {
  it('(f) returns a single spec merging expand and select from multiple specs', () => {
    const specs = [
      {
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
        expand: ['to_BusinessPartnerAddress'],
        select: ['BusinessPartner', 'BusinessPartnerFullName'],
      },
      {
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
        expand: ['to_BusinessPartnerRole', 'to_BusinessPartnerAddress'],
        select: ['BusinessPartner', 'IsNaturalPerson'],
      },
    ];

    const merged = mergeSpecs(specs);

    expect(merged.service).toBe('API_BUSINESS_PARTNER');
    expect(merged.entitySet).toBe('A_BusinessPartner');
    expect(merged.expand).toEqual(
      expect.arrayContaining(['to_BusinessPartnerAddress', 'to_BusinessPartnerRole']),
    );
    expect(merged.expand).toHaveLength(2);
    expect(merged.select).toEqual(
      expect.arrayContaining(['BusinessPartner', 'BusinessPartnerFullName', 'IsNaturalPerson']),
    );
    expect(merged.select).toHaveLength(3);
  });

  it('(f) handles specs with no expand/select', () => {
    const specs = [
      { service: 'SVC', entitySet: 'Entity', key: { Id: '1' } },
      { service: 'SVC', entitySet: 'Entity', key: { Id: '1' }, expand: ['Nav'] },
    ];

    const merged = mergeSpecs(specs);
    expect(merged.expand).toEqual(['Nav']);
    expect(merged.select).toBeUndefined();
  });

  it('(f) throws when called with an empty array', () => {
    expect(() => mergeSpecs([])).toThrow();
  });

  // -------------------------------------------------------------------------
  // F10: divergent specs throw a loud error
  // -------------------------------------------------------------------------

  it('(F10) throws when specs have different service values', () => {
    expect(() =>
      mergeSpecs([
        { service: 'API_BUSINESS_PARTNER', entitySet: 'A_BusinessPartner', key: { Id: '1' } },
        { service: 'API_SOMETHING_ELSE', entitySet: 'A_BusinessPartner', key: { Id: '1' } },
      ]),
    ).toThrow(/divergent specs/i);
  });

  it('(F10) throws when specs have different entitySet values', () => {
    expect(() =>
      mergeSpecs([
        { service: 'SVC', entitySet: 'EntityA', key: { Id: '1' } },
        { service: 'SVC', entitySet: 'EntityB', key: { Id: '1' } },
      ]),
    ).toThrow(/divergent specs/i);
  });

  it('(F10) throws when specs have different key values', () => {
    expect(() =>
      mergeSpecs([
        { service: 'SVC', entitySet: 'Entity', key: { Id: '1' } },
        { service: 'SVC', entitySet: 'Entity', key: { Id: '2' } },
      ]),
    ).toThrow(/divergent specs/i);
  });
});
