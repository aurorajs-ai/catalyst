/**
 * Unit tests for BusinessPartnerPollingSync.
 *
 * Strategy: direct instantiation (no TestingModule) — same pattern as
 * sap-event-mesh.scheduler.spec.ts. The class no longer uses @Interval;
 * scheduling is wired via OnModuleInit + SchedulerRegistry.
 *
 * Scenarios:
 *   (poll-a) happy path  — two pages; asserts fetchCollection calls + skip values,
 *                          project count, updateSyncState(true).
 *   (poll-b) disabled    — SAP_SYNC_POLL_ENABLED unset → tick is a no-op.
 *   (poll-c) resilience  — one record throws → scan continues; other records
 *                          projected; updateSyncState(true) still called.
 *   (poll-d) scan failure — fetchCollection throws → updateSyncState(false).
 *   (poll-e) never rejects — pollAll() resolves even on scan-level failure.
 *   (poll-f) onModuleInit — registers interval with period from SAP_SYNC_POLL_INTERVAL_MS.
 *   (poll-g) onModuleInit default — unset env → 900000 ms default.
 *   (poll-h) max-pages cap — OData ignores $skip (every call returns full page) →
 *                            loop stops at SAP_SYNC_POLL_MAX_PAGES; warn logged.
 *   (poll-i) per-record error → sapSyncError.record called with source=POLLING,
 *                               stage=PROJECT, entityKey from BusinessPartner field,
 *                               payload = the record.
 *   (poll-j) scan-level error → sapSyncError.record called with source=POLLING,
 *                               stage=FETCH, no entityKey/payload.
 */
import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import {
  SapSyncErrorService,
  SyncStateService,
} from '@app/sap-integration/application/services/index.js';
import { SapClient } from '@app/sap-integration/infrastructure/services/index.js';
import { SapEventProjector } from '@bridges/sap-integration/index.js';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { BusinessPartnerPollingSync } from './business-partner-polling.sync.js';

// ---------------------------------------------------------------------------
// Test doubles
// ---------------------------------------------------------------------------

const buildConfigService = (overrides: Record<string, string | number> = {}) => ({
  get: vi.fn((key: string, defaultValue?: unknown) => {
    if (key in overrides) return overrides[key];
    return defaultValue;
  }),
});

const buildSapClient = () => ({
  fetchCollection: vi.fn(),
});

const buildProjector = () => ({
  project: vi.fn<Promise<void>, [unknown, unknown]>().mockResolvedValue(undefined),
  remove: vi.fn(),
  fetchSpec: vi.fn(),
  handles: [] as string[],
});

const buildSyncState = () => ({
  updateSyncState: vi
    .fn<Promise<void>, [string | null | undefined, string, boolean]>()
    .mockResolvedValue(undefined),
});

const buildSapSyncError = () => ({
  record: vi.fn<Promise<void>, [unknown]>().mockResolvedValue(undefined),
});

const buildSchedulerRegistry = () =>
  ({
    addInterval: vi.fn(),
    getInterval: vi.fn(),
    deleteInterval: vi.fn(),
  }) as unknown as SchedulerRegistry;

// Helper: build N fake BP records
const makeRecords = (n: number): Record<string, string>[] =>
  Array.from({ length: n }, (_, i) => ({ BusinessPartner: `BP-${i}` }));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('BusinessPartnerPollingSync', () => {
  let sapClient: ReturnType<typeof buildSapClient>;
  let projector: ReturnType<typeof buildProjector>;
  let syncState: ReturnType<typeof buildSyncState>;
  let sapSyncError: ReturnType<typeof buildSapSyncError>;
  let configService: ReturnType<typeof buildConfigService>;
  let schedulerRegistry: SchedulerRegistry;
  let poller: BusinessPartnerPollingSync;

  beforeEach(() => {
    vi.clearAllMocks();

    sapClient = buildSapClient();
    projector = buildProjector();
    syncState = buildSyncState();
    sapSyncError = buildSapSyncError();
    schedulerRegistry = buildSchedulerRegistry();
    configService = buildConfigService({
      SAP_SYNC_POLL_ENABLED: 'true',
      SAP_SYNC_POLL_PAGE_SIZE: 3, // small page for test convenience
      SAP_CONNECTION_ID: 'TEST-S4',
    });

    poller = new BusinessPartnerPollingSync(
      sapClient as unknown as SapClient,
      projector as unknown as SapEventProjector,
      syncState as unknown as SyncStateService,
      sapSyncError as unknown as SapSyncErrorService,
      configService as unknown as ConfigService,
      schedulerRegistry,
    );
  });

  // -------------------------------------------------------------------------
  // poll-a: happy path — two pages
  // -------------------------------------------------------------------------

  it('(poll-a) fetches two pages with correct skip values, projects every record, calls updateSyncState(true)', async () => {
    const pageSize = 3;
    // First page full (3 records) → hasMore = true; second page partial (2) → stop.
    const page1 = makeRecords(pageSize);
    const page2 = makeRecords(2);

    sapClient.fetchCollection.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2);

    await poller.pollAll();

    // fetchCollection called twice, skip advances by pageSize on second call
    expect(sapClient.fetchCollection).toHaveBeenCalledTimes(2);
    expect(sapClient.fetchCollection).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        top: pageSize,
        skip: 0,
        expand: ['to_BusinessPartnerAddress', 'to_BusinessPartnerRole'],
        odataVersion: 'v2',
      }),
    );
    expect(sapClient.fetchCollection).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ skip: pageSize }),
    );

    // project called once per record across both pages (3 + 2 = 5)
    expect(projector.project).toHaveBeenCalledTimes(page1.length + page2.length);

    // updateSyncState called exactly once, with success=true
    expect(syncState.updateSyncState).toHaveBeenCalledTimes(1);
    expect(syncState.updateSyncState).toHaveBeenCalledWith('TEST-S4', 'BusinessPartner', true);
  });

  // -------------------------------------------------------------------------
  // poll-b: disabled — tick is a no-op
  // -------------------------------------------------------------------------

  it('(poll-b) does nothing when SAP_SYNC_POLL_ENABLED is not "true"', async () => {
    const disabledPoller = new BusinessPartnerPollingSync(
      sapClient as unknown as SapClient,
      projector as unknown as SapEventProjector,
      syncState as unknown as SyncStateService,
      sapSyncError as unknown as SapSyncErrorService,
      buildConfigService({}) as unknown as ConfigService, // SAP_SYNC_POLL_ENABLED unset
      schedulerRegistry,
    );

    await disabledPoller.pollAll();

    expect(sapClient.fetchCollection).not.toHaveBeenCalled();
    expect(projector.project).not.toHaveBeenCalled();
    expect(syncState.updateSyncState).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // poll-c: resilience — one failing record does not abort the scan
  // -------------------------------------------------------------------------

  it('(poll-c) continues after a record project() throws; remaining records are projected; updateSyncState(true) called', async () => {
    // Use 2 records (< pageSize=3) so hasMore=false after the first page — the loop
    // does not attempt a second fetchCollection that would return undefined.
    const page = makeRecords(2); // middle record will throw

    sapClient.fetchCollection.mockResolvedValueOnce(page);

    // Second record throws; first succeeds
    projector.project
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('ACL validation failed'));

    await poller.pollAll();

    // Both records were attempted (the error did not short-circuit the loop)
    expect(projector.project).toHaveBeenCalledTimes(page.length);

    // Scan-level success because fetchCollection itself did not throw
    expect(syncState.updateSyncState).toHaveBeenCalledWith('TEST-S4', 'BusinessPartner', true);
  });

  // -------------------------------------------------------------------------
  // poll-d: scan-level failure — fetchCollection throws → updateSyncState(false)
  // -------------------------------------------------------------------------

  it('(poll-d) calls updateSyncState(false) when fetchCollection itself throws', async () => {
    sapClient.fetchCollection.mockRejectedValueOnce(new Error('network timeout'));

    await poller.pollAll();

    expect(projector.project).not.toHaveBeenCalled();
    expect(syncState.updateSyncState).toHaveBeenCalledWith('TEST-S4', 'BusinessPartner', false);
  });

  // -------------------------------------------------------------------------
  // poll-e: tick resolves (does not reject) even on scan-level failure
  // -------------------------------------------------------------------------

  it('(poll-e) pollAll() resolves (never rejects) even when fetchCollection throws', async () => {
    sapClient.fetchCollection.mockRejectedValueOnce(new Error('boom'));

    await expect(poller.pollAll()).resolves.toBeUndefined();
  });

  // -------------------------------------------------------------------------
  // poll-f: onModuleInit registers the interval with the configured period
  // -------------------------------------------------------------------------

  it('(poll-f) onModuleInit() registers an interval via schedulerRegistry with the period from SAP_SYNC_POLL_INTERVAL_MS', () => {
    vi.useFakeTimers();
    const setIntervalSpy = vi.spyOn(global, 'setInterval');

    const customIntervalMs = 30_000;
    const customConfig = buildConfigService({ SAP_SYNC_POLL_INTERVAL_MS: customIntervalMs });
    const customPoller = new BusinessPartnerPollingSync(
      sapClient as unknown as SapClient,
      projector as unknown as SapEventProjector,
      syncState as unknown as SyncStateService,
      sapSyncError as unknown as SapSyncErrorService,
      customConfig as unknown as ConfigService,
      schedulerRegistry,
    );

    customPoller.onModuleInit();

    // setInterval was called with the configured period
    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), customIntervalMs);

    // SchedulerRegistry.addInterval was called with the canonical key
    expect(
      (schedulerRegistry as ReturnType<typeof buildSchedulerRegistry>).addInterval,
    ).toHaveBeenCalledWith('sap-bp-polling', expect.anything());

    setIntervalSpy.mockRestore();
    vi.useRealTimers();
  });

  // -------------------------------------------------------------------------
  // poll-g: onModuleInit falls back to 900000 when env var is unset
  // -------------------------------------------------------------------------

  it('(poll-g) onModuleInit() uses 900000 ms when SAP_SYNC_POLL_INTERVAL_MS is not set', () => {
    vi.useFakeTimers();
    const setIntervalSpy = vi.spyOn(global, 'setInterval');

    const defaultConfig = buildConfigService({}); // no SAP_SYNC_POLL_INTERVAL_MS
    const defaultPoller = new BusinessPartnerPollingSync(
      sapClient as unknown as SapClient,
      projector as unknown as SapEventProjector,
      syncState as unknown as SyncStateService,
      sapSyncError as unknown as SapSyncErrorService,
      defaultConfig as unknown as ConfigService,
      schedulerRegistry,
    );

    defaultPoller.onModuleInit();

    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 900_000);

    setIntervalSpy.mockRestore();
    vi.useRealTimers();
  });

  // -------------------------------------------------------------------------
  // poll-h: max-pages cap — OData ignores $skip → loop bounded by cap
  // -------------------------------------------------------------------------

  it('(poll-h) stops at SAP_SYNC_POLL_MAX_PAGES when the OData service ignores $skip and always returns a full page', async () => {
    const maxPages = 3;
    const capPoller = new BusinessPartnerPollingSync(
      sapClient as unknown as SapClient,
      projector as unknown as SapEventProjector,
      syncState as unknown as SyncStateService,
      sapSyncError as unknown as SapSyncErrorService,
      buildConfigService({
        SAP_SYNC_POLL_ENABLED: 'true',
        SAP_SYNC_POLL_PAGE_SIZE: 3,
        SAP_SYNC_POLL_MAX_PAGES: maxPages,
        SAP_CONNECTION_ID: 'TEST-S4',
      }) as unknown as ConfigService,
      schedulerRegistry,
    );

    // Always returns a full page (simulates an OData service that ignores $skip/$top).
    sapClient.fetchCollection.mockResolvedValue(makeRecords(3));

    const warnSpy = vi.spyOn(capPoller['logger'], 'warn');

    await capPoller.pollAll();

    // fetchCollection must be called exactly maxPages times — never more.
    expect(sapClient.fetchCollection).toHaveBeenCalledTimes(maxPages);

    // A warn must be emitted that names the cap value.
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(`SAP_SYNC_POLL_MAX_PAGES cap (${maxPages})`),
    );

    // Scan completes with success (records were projected; the cap is not an error).
    expect(syncState.updateSyncState).toHaveBeenCalledWith('TEST-S4', 'BusinessPartner', true);

    warnSpy.mockRestore();
  });

  // -------------------------------------------------------------------------
  // poll-i: per-record error → sapSyncError.record called with PROJECT stage
  // -------------------------------------------------------------------------

  it('(poll-i) per-record project() throw → sapSyncError.record called with source=POLLING, stage=PROJECT, entityKey and payload', async () => {
    const record = { BusinessPartner: 'BP-42', SomeField: 'value' };
    sapClient.fetchCollection.mockResolvedValueOnce([record]);

    const recordError = new Error('ACL validation failed');
    projector.project.mockRejectedValueOnce(recordError);

    await poller.pollAll();

    expect(sapSyncError.record).toHaveBeenCalledTimes(1);
    expect(sapSyncError.record).toHaveBeenCalledWith(
      expect.objectContaining({
        source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
        entityType: 'BusinessPartner',
        stage: SapIntegrationSapSyncErrorStageEnum.PROJECT,
        errorMessage: String(recordError),
        entityKey: 'BP-42',
        payload: record,
      }),
    );
  });

  // -------------------------------------------------------------------------
  // poll-j: scan-level error → sapSyncError.record called with FETCH stage
  // -------------------------------------------------------------------------

  it('(poll-j) scan-level fetchCollection throw → sapSyncError.record called with source=POLLING, stage=FETCH, no entityKey or payload', async () => {
    const scanError = new Error('network timeout');
    sapClient.fetchCollection.mockRejectedValueOnce(scanError);

    await poller.pollAll();

    expect(sapSyncError.record).toHaveBeenCalledTimes(1);
    expect(sapSyncError.record).toHaveBeenCalledWith(
      expect.objectContaining({
        source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
        entityType: 'BusinessPartner',
        stage: SapIntegrationSapSyncErrorStageEnum.FETCH,
        errorMessage: String(scanError),
      }),
    );
    // No entityKey or payload in the scan-level call
    const call = sapSyncError.record.mock.calls[0][0] as Record<string, unknown>;
    expect(call.entityKey).toBeUndefined();
    expect(call.payload).toBeUndefined();
  });
});
