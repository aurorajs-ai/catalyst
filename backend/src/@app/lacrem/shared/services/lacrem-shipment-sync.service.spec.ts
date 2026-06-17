// SYNTHESIZED — first test for LacremShipmentSyncService.
// Reconcile when additional integration coverage lands.
import { LacremShipmentStatusEnum } from '@api/graphql';
import { LacremCreateShipmentHandler } from '@app/lacrem/shipment';
import { Test } from '@nestjs/testing';
import { LacremDatasphereService } from './lacrem-datasphere.service';
import { LacremPushService } from './lacrem-push.service';
import { LacremShipmentSyncService } from './lacrem-shipment-sync.service';
import { LacremStockMapper } from './lacrem-stock.mapper';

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
  const datasphereService = { getStockData: jest.fn() };
  const pushService = { sendStock: jest.fn() };
  const createHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        LacremShipmentSyncService,
        { provide: LacremDatasphereService, useValue: datasphereService },
        { provide: LacremPushService, useValue: pushService },
        { provide: LacremCreateShipmentHandler, useValue: createHandler },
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
  // (a2) SUCCESS payload — error pre-push leaves payload null
  // ---------------------------------------------------------------------------
  it('error pre-push leaves payload null on a FAIL shipment', async () => {
    jest.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    // Fail on the datasphere fetch — the mapper never runs, so payload is never set.
    datasphereService.getStockData.mockRejectedValue(new Error('Datasphere unreachable'));
    createHandler.main.mockResolvedValue({});

    const syncPromise = service.syncStock().catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(DELAY_MS);
    await jest.advanceTimersByTimeAsync(DELAY_MS);
    await syncPromise;

    jest.useRealTimers();

    const [firstFailPayload] = createHandler.main.mock.calls.map((c) => c[0]);
    expect(firstFailPayload.status).toBe(LacremShipmentStatusEnum.FAIL);
    // payload is not set on FAIL shipments — it must be absent (undefined).
    expect(firstFailPayload.payload).toBeUndefined();
  });

  // ---------------------------------------------------------------------------
  // (b) RETRY path — fails twice, succeeds on the third attempt
  // ---------------------------------------------------------------------------
  it('retries up to MAX_RETRIES=3 with 15-min delay between attempts', async () => {
    jest.useFakeTimers();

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
    await jest.advanceTimersByTimeAsync(DELAY_MS);
    // Attempt 2 fails → advance past the 15-min delay → attempt 3 starts.
    await jest.advanceTimersByTimeAsync(DELAY_MS);

    // Attempt 3 succeeds — let the promise settle.
    await syncPromise;

    jest.useRealTimers();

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
    jest.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    const syncError = new Error('Permanent failure');
    datasphereService.getStockData.mockRejectedValue(syncError);
    createHandler.main.mockResolvedValue({});

    // Attach .catch() immediately so the rejection is handled before any
    // await below — prevents Jest from treating it as unhandled.
    const syncPromise = service.syncStock().catch((e: unknown) => e);

    // Drive the two 15-min delays between attempts.
    await jest.advanceTimersByTimeAsync(DELAY_MS);
    await jest.advanceTimersByTimeAsync(DELAY_MS);

    const result = await syncPromise;

    jest.useRealTimers();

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
    jest.useFakeTimers();

    const DELAY_MS = 15 * 60 * 1000;
    const syncError = new Error('HTTP 503: Service Unavailable');
    datasphereService.getStockData.mockRejectedValue(syncError);
    createHandler.main.mockResolvedValue({});

    // Attach .catch() immediately to prevent unhandled rejection during timer advance.
    const syncPromise = service.syncStock().catch((e: unknown) => e);
    await jest.advanceTimersByTimeAsync(DELAY_MS);
    await jest.advanceTimersByTimeAsync(DELAY_MS);
    await syncPromise;

    jest.useRealTimers();

    const [firstCall] = createHandler.main.mock.calls.map((c) => c[0]);
    expect(typeof firstCall.response).toBe('string');
    expect(firstCall.response).toContain('HTTP 503');
  });
});
