/**
 * Unit tests for LacremDatasphereService.
 *
 * TDD — written before implementation existed (red phase).
 *
 * Behaviours under test:
 *   (a) Success path — returns the parsed response value.
 *   (b) One retry after 401 — invalidates token via LacremSapAuthService and retries once successfully.
 *   (c) Re-throws if the second attempt also returns 401.
 *   (d) Re-throws non-401 errors without retrying.
 *
 * HttpService is always mocked — zero network.
 */

import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AxiosError } from 'axios';
import { of, throwError } from 'rxjs';
import type { Mock } from 'vitest';
import { LacremDatasphereService } from './lacrem-datasphere.service.js';
import { LacremSapAuthService } from './lacrem-sap-auth.service.js';
import type { SapDatasphereStockResponse } from './lacrem-stock.mapper.js';

const API_BASE_URL = 'https://datasphere.example.com/odata/v4';
const STOCK_VIEW = 'ANALYTICAL_MODEL_V_EQUIPOS_RFV_CLIENTES_LACREM';

/** Minimal fake SAP Datasphere response. */
const FAKE_RESPONSE: SapDatasphereStockResponse = {
  value: [
    {
      WERKS: 'ES01',
      MATERIAL: 'MAT-001',
      MATERIAL_T: 'Material description',
      PRODUCTHIERARC1_Jerarqua_de_pr_T: 'Jerarquia N2',
      PRODUCTHIERARC2_Jerarqua_de_pr_T: 'Jerarquia N3',
      REGION_Direccin_T: 'Region description',
      REGION_Direccin: 'ES-AND',
      POSTALCODE_Direccin: '29001',
      CANTIDAD_LIBRE_UTILIZACION: 5,
      CANTIDAD_CALIDAD: 1,
      CANTIDAD_BLOQUEADO: 0,
    },
  ],
};

/** Builds a fake Axios 401 error matching the shape the service inspects. */
const build401Error = (): AxiosError =>
  Object.assign(new Error('Unauthorized') as AxiosError, {
    response: {
      status: 401,
      data: {},
      headers: {},
      config: {} as never,
      statusText: 'Unauthorized',
    },
    isAxiosError: true,
  });

/** Builds a fake Axios non-401 error. */
const build503Error = (): AxiosError =>
  Object.assign(new Error('Service Unavailable') as AxiosError, {
    response: {
      status: 503,
      data: {},
      headers: {},
      config: {} as never,
      statusText: 'Service Unavailable',
    },
    isAxiosError: true,
  });

describe('LacremDatasphereService', () => {
  let service: LacremDatasphereService;
  let httpService: { get: Mock };
  let monitor: { createHttpService: Mock };
  let sapAuthService: { getAccessToken: Mock; invalidateToken: Mock };

  beforeEach(async () => {
    vi.clearAllMocks();

    httpService = { get: vi.fn() };

    monitor = { createHttpService: vi.fn(() => httpService) };
    sapAuthService = { getAccessToken: vi.fn(), invalidateToken: vi.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        LacremDatasphereService,
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
        { provide: LacremSapAuthService, useValue: sapAuthService },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) => {
              if (key === 'LACREM_SAP_API_BASE_URL') return API_BASE_URL;
              throw new Error(`Config key "${key}" not found`);
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(LacremDatasphereService);
  });

  it('creates its HTTP client through the monitor with its declaration', () => {
    expect(monitor.createHttpService).toHaveBeenCalledWith({
      system: 'lacrem',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });
  });

  // ---------------------------------------------------------------------------
  // (a) Success path
  // ---------------------------------------------------------------------------
  it('(a) returns the parsed response value on a successful GET', async () => {
    sapAuthService.getAccessToken.mockResolvedValue('valid-token');
    httpService.get.mockReturnValue(of({ data: FAKE_RESPONSE }));

    const result = await service.getStockData();

    expect(result).toEqual(FAKE_RESPONSE);
    expect(httpService.get).toHaveBeenCalledTimes(1);
    expect(httpService.get).toHaveBeenCalledWith(
      `${API_BASE_URL}/${STOCK_VIEW}/`,
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer valid-token' }),
      }),
    );
  });

  // ---------------------------------------------------------------------------
  // (b) One retry after 401
  // ---------------------------------------------------------------------------
  it('(b) invalidates token and retries once after a 401 response', async () => {
    sapAuthService.getAccessToken
      .mockResolvedValueOnce('stale-token')
      .mockResolvedValueOnce('fresh-token');
    sapAuthService.invalidateToken.mockReturnValue(undefined);

    httpService.get
      .mockReturnValueOnce(throwError(() => build401Error()))
      .mockReturnValueOnce(of({ data: FAKE_RESPONSE }));

    const result = await service.getStockData();

    expect(result).toEqual(FAKE_RESPONSE);
    expect(sapAuthService.invalidateToken).toHaveBeenCalledTimes(1);
    expect(sapAuthService.getAccessToken).toHaveBeenCalledTimes(2);
    expect(httpService.get).toHaveBeenCalledTimes(2);

    // Second call must use the fresh token.
    const [, secondCallArgs] = httpService.get.mock.calls;
    expect(secondCallArgs[1]).toMatchObject({
      headers: expect.objectContaining({ Authorization: 'Bearer fresh-token' }),
    });
  });

  // ---------------------------------------------------------------------------
  // (c) Re-throws if the second attempt also returns 401
  // ---------------------------------------------------------------------------
  it('(c) re-throws if the retry also returns 401', async () => {
    sapAuthService.getAccessToken
      .mockResolvedValueOnce('stale-token')
      .mockResolvedValueOnce('fresh-token');
    sapAuthService.invalidateToken.mockReturnValue(undefined);

    const error401 = build401Error();
    httpService.get.mockReturnValue(throwError(() => error401));

    await expect(service.getStockData()).rejects.toThrow('Unauthorized');

    expect(sapAuthService.invalidateToken).toHaveBeenCalledTimes(1);
    expect(httpService.get).toHaveBeenCalledTimes(2);
  });

  // ---------------------------------------------------------------------------
  // (d) Non-401 errors are not retried
  // ---------------------------------------------------------------------------
  it('(d) re-throws non-401 errors without retrying', async () => {
    sapAuthService.getAccessToken.mockResolvedValue('valid-token');
    httpService.get.mockReturnValue(throwError(() => build503Error()));

    await expect(service.getStockData()).rejects.toMatchObject({
      response: { status: 503 },
    });

    expect(sapAuthService.invalidateToken).not.toHaveBeenCalled();
    expect(httpService.get).toHaveBeenCalledTimes(1);
  });
});
