// SYNTHESIZED — first test for LacremShipmentSyncService.
// Reconcile when additional integration coverage lands.
import { LacremShipmentStatusEnum } from '@api/graphql.js';
import { LacremCreateShipmentHandler } from '@app/lacrem/shipment/index.js';
import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { Test } from '@nestjs/testing';
import { AsyncLocalStorage } from 'node:async_hooks';
import { LacremDatasphereService } from './lacrem-datasphere.service.js';
import { LacremPushService } from './lacrem-push.service.js';
import { LacremShipmentSyncService } from './lacrem-shipment-sync.service.js';
import { LacremStockMapper } from './lacrem-stock.mapper.js';

/**
 * Fake Datasphere response: two records that the real mapper will combine
 * into a single Lacrem record (same WERKS+MATERIAL key).
 */
const FAKE_SAP_RESPONSE = {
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
      CANTIDAD_LIBRE_UTILIZACION: 10,
      CANTIDAD_CALIDAD: 2,
      CANTIDAD_BLOQUEADO: 1,
    },
  ],
};

const FAKE_LACREM_RECORDS = LacremStockMapper.toLacremFormat(FAKE_SAP_RESPONSE);

describe('LacremShipmentSyncService', () => {
  let service: LacremShipmentSyncService;

  // --- mocks (reset in beforeEach) ---
  const datasphereService = { getStockData: vi.fn() };
  const pushService = { sendStock: vi.fn() };
  const createHandler = { main: vi.fn() };
  // Pass-through monitor that scopes the key through async hops, like the real one.
  const scope = new AsyncLocalStorage<string>();
  const monitor = {
    withBusinessKey: vi.fn(<T>(key: string, fn: () => T): T => scope.run(key, fn)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        LacremShipmentSyncService,
        { provide: LacremDatasphereService, useValue: datasphereService },
        { provide: LacremPushService, useValue: pushService },
        { provide: LacremCreateShipmentHandler, useValue: createHandler },
        { provide: AUDITING_HTTP_MONITOR, useValue: monitor },
      ],
    }).compile();

    service = moduleRef.get(LacremShipmentSyncService);
  });

  // ---------------------------------------------------------------------------
  // (a) SUCCESS path — completes on first attempt
  // ---------------------------------------------------------------------------
  it('completes on the first attempt and creates a SUCCESS shipment', async () => {
    datasphereService.getStockData.mockResolvedValue(FAKE_SAP_RESPONSE);
    pushService.sendStock.mockResolvedValue('HTTP 200');
    createHandler.main.mockResolvedValue({});

    await service.syncStock();

    expect(datasphereService.getStockData).toHaveBeenCalledTimes(1);
    expect(pushService.sendStock).toHaveBeenCalledWith(FAKE_LACREM_RECORDS);
    expect(createHandler.main).toHaveBeenCalledTimes(1);

    const [shipmentPayload] = createHandler.main.mock.calls[0];
    expect(shipmentPayload).toMatchObject({
      status: LacremShipmentStatusEnum.SUCCESS,
      attemptNumber: 1,
    });
    expect(shipmentPayload.id).toBeDefined();
    expect(shipmentPayload.executedAt).toBeInstanceOf(Date);
    // SUCCESS shipment carries the transformed records in `payload`.
    expect(shipmentPayload.payload).toEqual(FAKE_LACREM_RECORDS);
  });

  // ---------------------------------------------------------------------------
  // (a1) Business key — the HTTP calls of an attempt are searchable by its shipment id
  // ---------------------------------------------------------------------------
  it('runs the SAP pull and the Lacrem push inside a business-key scope equal to the shipment id', async () => {
    const keysSeen: Array<string | undefined> = [];
    datasphereService.getStockData.mockImplementation(async () => {
      keysSeen.push(scope.getStore());
      return FAKE_SAP_RESPONSE;
    });
    pushService.sendStock.mockImplementation(async () => {
      keysSeen.push(scope.getStore());
      return 'HTTP 200';
    });
    createHandler.main.mockResolvedValue({});

    await service.syncStock();

    const [shipmentPayload] = createHandler.main.mock.calls[0];
    expect(keysSeen).toEqual([shipmentPayload.id, shipmentPayload.id]);
  });

  // ---------------------------------------------------------------------------
  // (a2) SUCCESS payload — error pre-push leaves payload null
  // ---------------------------------------------------------------------------
  it('error pre-push leaves payload null on a FAIL shipment', async () => {
    vi.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    // Fail on the datasphere fetch — the mapper never runs, so payload is never set.
    datasphereService.getStockData.mockRejectedValue(new Error('Datasphere unreachable'));
    createHandler.main.mockResolvedValue({});

    const syncPromise = service.syncStock().catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(DELAY_MS);
    await vi.advanceTimersByTimeAsync(DELAY_MS);
    await syncPromise;

    vi.useRealTimers();

    const [firstFailPayload] = createHandler.main.mock.calls.map((c) => c[0]);
    expect(firstFailPayload.status).toBe(LacremShipmentStatusEnum.FAIL);
    // payload is not set on FAIL shipments — it must be absent (undefined).
    expect(firstFailPayload.payload).toBeUndefined();
  });

  // ---------------------------------------------------------------------------
  // (b) RETRY path — fails twice, succeeds on the third attempt
  // ---------------------------------------------------------------------------
  it('retries up to MAX_RETRIES=3 with 15-min delay between attempts', async () => {
    vi.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    const syncError = new Error('Push failed');
    datasphereService.getStockData.mockResolvedValue(FAKE_SAP_RESPONSE);
    pushService.sendStock
      .mockRejectedValueOnce(syncError)
      .mockRejectedValueOnce(syncError)
      .mockResolvedValueOnce('HTTP 200');
    createHandler.main.mockResolvedValue({});

    // Start sync — it will pause at the first 15-min retry delay.
    const syncPromise = service.syncStock();

    // Attempt 1 fails → advance past the 15-min delay → attempt 2 starts.
    await vi.advanceTimersByTimeAsync(DELAY_MS);
    // Attempt 2 fails → advance past the 15-min delay → attempt 3 starts.
    await vi.advanceTimersByTimeAsync(DELAY_MS);

    // Attempt 3 succeeds — let the promise settle.
    await syncPromise;

    vi.useRealTimers();

    expect(datasphereService.getStockData).toHaveBeenCalledTimes(3);
    expect(pushService.sendStock).toHaveBeenCalledTimes(3);
    expect(createHandler.main).toHaveBeenCalledTimes(3);

    // First two attempts → FAIL
    const [call1, call2, call3] = createHandler.main.mock.calls.map((c) => c[0]);
    expect(call1).toMatchObject({ status: LacremShipmentStatusEnum.FAIL, attemptNumber: 1 });
    expect(call2).toMatchObject({ status: LacremShipmentStatusEnum.FAIL, attemptNumber: 2 });
    // Third attempt → SUCCESS
    expect(call3).toMatchObject({ status: LacremShipmentStatusEnum.SUCCESS, attemptNumber: 3 });
  });

  // ---------------------------------------------------------------------------
  // (c) EXHAUSTED path — fails all 3 attempts, propagates the last error
  // ---------------------------------------------------------------------------
  it('propagates the error after exhausting all 3 attempts', async () => {
    vi.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    const syncError = new Error('Permanent failure');
    datasphereService.getStockData.mockRejectedValue(syncError);
    createHandler.main.mockResolvedValue({});

    // Attach .catch() immediately so the rejection is handled before any
    // await below — prevents Node from treating it as an unhandled rejection.
    const syncPromise = service.syncStock().catch((e: unknown) => e);

    // Drive the two 15-min delays between attempts.
    await vi.advanceTimersByTimeAsync(DELAY_MS);
    await vi.advanceTimersByTimeAsync(DELAY_MS);

    const result = await syncPromise;

    vi.useRealTimers();

    expect(result).toBeInstanceOf(Error);
    expect((result as Error).message).toBe('Permanent failure');

    // All 3 attempts recorded as FAIL
    expect(createHandler.main).toHaveBeenCalledTimes(3);
    createHandler.main.mock.calls.forEach(([payload], idx) => {
      expect(payload).toMatchObject({
        status: LacremShipmentStatusEnum.FAIL,
        attemptNumber: idx + 1,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // (d) Payload correctness — failed attempt carries error string in `response`
  // ---------------------------------------------------------------------------
  it('stores the error message in `response` for a FAIL shipment', async () => {
    vi.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    const syncError = new Error('HTTP 503: Service Unavailable');
    datasphereService.getStockData.mockRejectedValue(syncError);
    createHandler.main.mockResolvedValue({});

    // Attach .catch() immediately to prevent unhandled rejection during timer advance.
    const syncPromise = service.syncStock().catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(DELAY_MS);
    await vi.advanceTimersByTimeAsync(DELAY_MS);
    await syncPromise;

    vi.useRealTimers();

    const [firstCall] = createHandler.main.mock.calls.map((c) => c[0]);
    expect(typeof firstCall.response).toBe('string');
    expect(firstCall.response).toContain('HTTP 503');
  });
});
