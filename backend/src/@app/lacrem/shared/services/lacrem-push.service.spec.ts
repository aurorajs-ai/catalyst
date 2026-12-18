/**
 * Unit tests for LacremPushService.
 *
 * TDD — written before implementation existed (red phase).
 *
 * Behaviours under test:
 *   (a) Builds the Authorization header as Basic base64(username:password).
 *   (b) Makes a POST with body { stock: records }.
 *   (c) Uses the 5-minute (300 000 ms) timeout.
 *   (d) Returns the human-readable status string "HTTP <code>".
 *
 * HttpService is always mocked — zero network.
 */

import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { of } from 'rxjs';
import type { Mock } from 'vitest';
import { LacremPushService } from './lacrem-push.service.js';
import type { LacremStockRecord } from './lacrem-stock.mapper.js';

const API_URL = 'https://lacrem-api.example.com/stock';
const USERNAME = 'lacrem-user';
const PASSWORD = 'lacrem-pass';

/** One minimal stock record for POST body assertions. */
const FAKE_RECORDS: LacremStockRecord[] = [
  {
    centro: 'ES01',
    jerarquia_n2: 'Jerarquia N2',
    jerarquia_n3: 'Jerarquia N3',
    numero_material_codigo: 'MAT-001',
    numero_material_descripcion: 'Material description',
    region_descripcion: 'Region description',
    region_codigo: 'ES-AND',
    codigo_postal: '29001',
    cantidad_libre_utilizacion: 5,
    cantidad_calidad: 1,
    cantidad_bloqueado: 0,
  },
];

describe('LacremPushService', () => {
  let service: LacremPushService;
  let httpService: { post: Mock };
  let monitor: { createHttpService: Mock };

  beforeEach(async () => {
    vi.clearAllMocks();

    httpService = { post: vi.fn() };

    monitor = { createHttpService: vi.fn(() => httpService) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        LacremPushService,
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) => {
              const configMap: Record<string, string> = {
                LACREM_API_URL: API_URL,
                LACREM_USERNAME: USERNAME,
                LACREM_PASSWORD: PASSWORD,
              };
              const value = configMap[key];
              if (value === undefined) throw new Error(`Config key "${key}" not found`);
              return value;
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(LacremPushService);
  });

  it('creates its HTTP client through the monitor with its declaration', () => {
    expect(monitor.createHttpService).toHaveBeenCalledWith({
      system: 'lacrem',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });
  });

  // ---------------------------------------------------------------------------
  // (a) Authorization header — Basic base64(username:password)
  // ---------------------------------------------------------------------------
  it('(a) sends the Authorization header as Basic base64(username:password)', async () => {
    httpService.post.mockReturnValue(of({ status: 200 }));

    await service.sendStock(FAKE_RECORDS);

    const expectedBasic = Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64');
    expect(httpService.post).toHaveBeenCalledWith(
      API_URL,
      expect.anything(),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: `Basic ${expectedBasic}`,
        }),
      }),
    );
  });

  // ---------------------------------------------------------------------------
  // (b) POST body — { stock: records }
  // ---------------------------------------------------------------------------
  it('(b) POSTs with body { stock: records }', async () => {
    httpService.post.mockReturnValue(of({ status: 200 }));

    await service.sendStock(FAKE_RECORDS);

    expect(httpService.post).toHaveBeenCalledWith(
      API_URL,
      { stock: FAKE_RECORDS },
      expect.anything(),
    );
  });

  // ---------------------------------------------------------------------------
  // (c) Timeout — 5 minutes (300 000 ms)
  // ---------------------------------------------------------------------------
  it('(c) configures the request with a 300 000 ms timeout', async () => {
    httpService.post.mockReturnValue(of({ status: 200 }));

    await service.sendStock(FAKE_RECORDS);

    expect(httpService.post).toHaveBeenCalledWith(
      API_URL,
      expect.anything(),
      expect.objectContaining({ timeout: 300_000 }),
    );
  });

  // ---------------------------------------------------------------------------
  // (d) Return value — "HTTP <status-code>"
  // ---------------------------------------------------------------------------
  it('(d) returns the HTTP status code as a human-readable string', async () => {
    httpService.post.mockReturnValue(of({ status: 200 }));

    const result = await service.sendStock(FAKE_RECORDS);

    expect(result).toBe('HTTP 200');
  });
});
