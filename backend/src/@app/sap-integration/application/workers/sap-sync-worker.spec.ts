/**
 * TDD — W6 Phase 8.1 + W2 Phase 3.1
 *
 * Tests the dispatch logic of SapSyncWorker directly (NOT via the full NestJS
 * TestingModule with the real @Processor decorator) to avoid the BullMQ +
 * ts-jest ESM incompatibility documented in gotcha 3 of the backend map.
 *
 * Strategy: instantiate SapSyncWorker with manually constructed mock deps and
 * call dispatch() / onWorkerFailed() directly.
 */
import type { SapEvent, SapEventProjector, SapFetchSpec } from '@bridges/sap-integration';
import { Job } from 'bullmq';
import type { EventLogService } from '../services/event-log.service';
import type { SapSyncErrorService } from '../services/sap-sync-error.service';
import type { SyncStateService } from '../services/sync-state.service';
import { SapSyncJobPayload, SapSyncWorker } from './sap-sync-worker';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEvent(type: string, overrides: Partial<SapEvent> = {}): SapEvent {
  return {
    id: 'evt-001',
    type,
    time: '2026-06-22T12:00:00.000Z',
    source: '/sap/s4/em/BusinessPartner',
    data: { BusinessPartner: '1000667' },
    ...overrides,
  };
}

function makeFailedJob(
  event: SapEvent,
  attemptsMade: number,
  maxAttempts: number,
  connectionId: string | null = null,
): Job<SapSyncJobPayload> {
  const stub: Partial<Job<SapSyncJobPayload>> & { opts: { attempts: number } } = {
    data: { event, connectionId },
    attemptsMade,
    id: 'job-2',
    opts: { attempts: maxAttempts },
  };
  return stub as Job<SapSyncJobPayload>;
}

const BASE_SPEC: SapFetchSpec = {
  service: 'API_BUSINESS_PARTNER',
  entitySet: 'A_BusinessPartner',
  key: { BusinessPartner: '1000667' },
  expand: ['to_BusinessPartnerAddress'],
};

function makeProjector(keys: string[], fetchSpec: SapFetchSpec = BASE_SPEC): SapEventProjector {
  const projector: SapEventProjector = {
    handles: keys,
    fetchSpec: jest.fn().mockReturnValue(fetchSpec),
    project: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn().mockResolvedValue(undefined),
  };
  return projector;
}

// ---------------------------------------------------------------------------
// Mock KeyedHandlerRegistry (minimal shape — only resolveAll is used by worker)
// ---------------------------------------------------------------------------

interface MockRegistry {
  resolveAll: jest.Mock<SapEventProjector[], [string]>;
}

function makeRegistry(projectors: SapEventProjector[]): MockRegistry {
  return { resolveAll: jest.fn().mockReturnValue(projectors) };
}

// ---------------------------------------------------------------------------
// Factory: build a worker with mock deps (bypasses @Processor ESM limit)
// ---------------------------------------------------------------------------

function buildWorker(
  registry: MockRegistry,
  sap: { fetch: jest.Mock },
  eventLog: Partial<EventLogService>,
  syncState: Partial<SyncStateService>,
  sapSyncError: Partial<SapSyncErrorService> = { record: jest.fn().mockResolvedValue(undefined) },
): SapSyncWorker {
  // Direct instantiation avoids @Processor ESM wiring in ts-jest
  return new SapSyncWorker(
    registry as never,
    sap as never,
    eventLog as never,
    syncState as never,
    sapSyncError as never,
  );
}

// ---------------------------------------------------------------------------
// Suite: dispatch()
// ---------------------------------------------------------------------------

describe('SapSyncWorker — dispatch()', () => {
  let sap: { fetch: jest.Mock };
  let eventLog: { markProcessed: jest.Mock; markDeadLettered: jest.Mock };
  let syncState: { updateSyncState: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    sap = { fetch: jest.fn().mockResolvedValue({ BusinessPartner: '1000667' }) };
    eventLog = {
      markProcessed: jest.fn().mockResolvedValue(undefined),
      markDeadLettered: jest.fn().mockResolvedValue(undefined),
    };
    syncState = { updateSyncState: jest.fn().mockResolvedValue(undefined) };
  });

  // -------------------------------------------------------------------------
  // Scenario (a): Created event + 2 projectors → ONE fetch, project on each
  // -------------------------------------------------------------------------

  it('(a) Created event with 2 projectors: calls fetch once with merged spec and project on each', async () => {
    const specA: SapFetchSpec = {
      service: 'API_BUSINESS_PARTNER',
      entitySet: 'A_BusinessPartner',
      key: { BusinessPartner: '1000667' },
      expand: ['to_BusinessPartnerAddress'],
    };
    const specB: SapFetchSpec = {
      service: 'API_BUSINESS_PARTNER',
      entitySet: 'A_BusinessPartner',
      key: { BusinessPartner: '1000667' },
      expand: ['to_BusinessPartnerRole'],
    };
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1'], specA);
    const p2 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1'], specB);
    const registry = makeRegistry([p1, p2]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    await worker.dispatch(event);

    expect(registry.resolveAll).toHaveBeenCalledWith(
      'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
    );
    expect(p1.fetchSpec).toHaveBeenCalledWith(event);
    expect(p2.fetchSpec).toHaveBeenCalledWith(event);
    expect(sap.fetch).toHaveBeenCalledTimes(1);
    const fetchArg = sap.fetch.mock.calls[0][0] as SapFetchSpec;
    expect(fetchArg.expand).toEqual(
      expect.arrayContaining(['to_BusinessPartnerAddress', 'to_BusinessPartnerRole']),
    );
    expect(p1.project).toHaveBeenCalledWith(expect.anything(), event);
    expect(p2.project).toHaveBeenCalledWith(expect.anything(), event);
    expect(p1.remove).not.toHaveBeenCalled();
    expect(p2.remove).not.toHaveBeenCalled();
  });

  it('(a) Changed event with 3 projectors: fetch called exactly once', async () => {
    const projectors = [
      makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1']),
      makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1']),
      makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1']),
    ];
    const registry = makeRegistry(projectors);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1');
    await worker.dispatch(event);

    expect(sap.fetch).toHaveBeenCalledTimes(1);
    for (const p of projectors) {
      expect(p.project).toHaveBeenCalledTimes(1);
    }
  });

  // -------------------------------------------------------------------------
  // Scenario (b): Deleted event with extractable key → remove on each projector
  // -------------------------------------------------------------------------

  it('(b) Deleted event with key in data: invokes remove on each projector without any OData fetch', async () => {
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1']);
    const p2 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1']);
    const registry = makeRegistry([p1, p2]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1');
    await worker.dispatch(event);

    expect(sap.fetch).not.toHaveBeenCalled();
    expect(p1.remove).toHaveBeenCalledWith('1000667', event);
    expect(p2.remove).toHaveBeenCalledWith('1000667', event);
    expect(p1.project).not.toHaveBeenCalled();
    expect(p2.project).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Scenario (b-nokey / F9): Deleted event with NO extractable key → skip remove
  // -------------------------------------------------------------------------

  it('(b-nokey / F9) Deleted event with no string key in data: skips remove to avoid fabricated key', async () => {
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1']);
    const registry = makeRegistry([p1]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    // data has only numeric values — no extractable string key
    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1', {
      data: { SomeNumericKey: 12345 },
    });
    await worker.dispatch(event);

    expect(sap.fetch).not.toHaveBeenCalled();
    // remove must NOT be called when no usable key can be extracted (F9)
    expect(p1.remove).not.toHaveBeenCalled();
    // markProcessed still called — event was processed (just no remove action)
    expect(eventLog.markProcessed).toHaveBeenCalledWith('evt-001');
  });

  // -------------------------------------------------------------------------
  // Scenario (c): No projector for type → no fetch, no project, early return
  // -------------------------------------------------------------------------

  it('(c) No projector for event type: returns early with no fetch, no mark, no sync', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.unknownentity.v1.SomeEntity.Created.v1');
    await worker.dispatch(event);

    expect(sap.fetch).not.toHaveBeenCalled();
    expect(eventLog.markProcessed).not.toHaveBeenCalled();
    expect(syncState.updateSyncState).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Scenario (d): Success path → markProcessed + updateSyncState with connectionId
  // -------------------------------------------------------------------------

  it('(d) Success with connectionId=null: updateSyncState receives null connectionId', async () => {
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    const registry = makeRegistry([p1]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    await worker.dispatch(event, null);

    expect(eventLog.markProcessed).toHaveBeenCalledWith('evt-001');
    expect(syncState.updateSyncState).toHaveBeenCalledWith(
      null,
      'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      true,
    );
  });

  it('(d) Success with connectionId set: updateSyncState receives the connectionId', async () => {
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    const registry = makeRegistry([p1]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    await worker.dispatch(event, 'conn-uuid-abc');

    expect(syncState.updateSyncState).toHaveBeenCalledWith(
      'conn-uuid-abc',
      'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      true,
    );
  });

  // -------------------------------------------------------------------------
  // Scenario (f): project() throw propagates out of dispatch()
  // -------------------------------------------------------------------------

  it('(f) project() throw propagates out of dispatch() so BullMQ can retry', async () => {
    const projector = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    (projector.project as jest.Mock).mockRejectedValue(new Error('Sequelize connection lost'));
    const registry = makeRegistry([projector]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    await expect(worker.dispatch(event)).rejects.toThrow('Sequelize connection lost');

    expect(eventLog.markProcessed).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Scenario (g): fetch() throw propagates out of dispatch()
  // -------------------------------------------------------------------------

  it('(g) fetch() throw propagates out of dispatch() so BullMQ can retry', async () => {
    sap.fetch.mockRejectedValue(new Error('SAP OData timeout'));
    const projector = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    const registry = makeRegistry([projector]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    await expect(worker.dispatch(event)).rejects.toThrow('SAP OData timeout');

    expect(eventLog.markProcessed).not.toHaveBeenCalled();
    expect(projector.project).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Suite: onWorkerFailed()
// ---------------------------------------------------------------------------

describe('SapSyncWorker — onWorkerFailed()', () => {
  let sap: { fetch: jest.Mock };
  let eventLog: { markProcessed: jest.Mock; markDeadLettered: jest.Mock };
  let syncState: { updateSyncState: jest.Mock };
  let sapSyncError: { record: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    sap = { fetch: jest.fn() };
    eventLog = {
      markProcessed: jest.fn().mockResolvedValue(undefined),
      markDeadLettered: jest.fn().mockResolvedValue(undefined),
    };
    syncState = { updateSyncState: jest.fn().mockResolvedValue(undefined) };
    sapSyncError = { record: jest.fn().mockResolvedValue(undefined) };
  });

  it('(e-exhausted) EXHAUSTED job (attemptsMade=3, opts.attempts=3): calls markDeadLettered + updateSyncState(null, _, false)', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 3, 3, null);
    const error = new Error('SAP 429 throttle limit exceeded');

    await worker.onWorkerFailed(job, error);

    expect(eventLog.markDeadLettered).toHaveBeenCalledWith('evt-001');
    expect(syncState.updateSyncState).toHaveBeenCalledWith(
      null,
      'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      false,
    );
  });

  it('(e-exhausted-with-conn) EXHAUSTED job with connectionId: threads connectionId into updateSyncState', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 3, 3, 'conn-uuid-xyz');
    const error = new Error('SAP 429 throttle limit exceeded');

    await worker.onWorkerFailed(job, error);

    expect(eventLog.markDeadLettered).toHaveBeenCalledWith('evt-001');
    expect(syncState.updateSyncState).toHaveBeenCalledWith(
      'conn-uuid-xyz',
      'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      false,
    );
  });

  it('(e-transient) NON-EXHAUSTED failure (attemptsMade=1, opts.attempts=3): does NOT call markDeadLettered', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 1, 3);
    const error = new Error('Transient network error');

    await worker.onWorkerFailed(job, error);

    expect(eventLog.markDeadLettered).not.toHaveBeenCalled();
    expect(syncState.updateSyncState).not.toHaveBeenCalled();
  });

  it('(e-missing-data) Failed hook with missing job data: handles gracefully without throwing', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const emptyJob = { data: undefined, id: 'orphan' } as Job<SapSyncJobPayload>;
    await expect(worker.onWorkerFailed(emptyJob, new Error('unknown'))).resolves.toBeUndefined();
  });

  // -------------------------------------------------------------------------
  // W2 / 3.1 — sapSyncError.record() wiring in the exhausted branch
  // -------------------------------------------------------------------------

  it('(w2-exhausted-record) EXHAUSTED job: calls sapSyncError.record once with source=EVENT_MESH, eventId, entityType, and errorMessage', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 3, 3, null);
    const error = new Error('SAP 429 throttle limit exceeded');

    await worker.onWorkerFailed(job, error);

    expect(sapSyncError.record).toHaveBeenCalledTimes(1);
    const call = sapSyncError.record.mock.calls[0][0];
    expect(call.source).toBe('EVENT_MESH');
    expect(call.eventId).toBe('evt-001');
    expect(call.entityType).toBe('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    expect(typeof call.errorMessage).toBe('string');
    expect(call.errorMessage.length).toBeGreaterThan(0);
  });

  it('(w2-exhausted-record-key) EXHAUSTED job: entityKey is the extracted key from event.data', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    // data has BusinessPartner: '1000667' → keyOf returns '1000667'
    const job = makeFailedJob(event, 3, 3, null);

    await worker.onWorkerFailed(job, new Error('projection failed'));

    const call = sapSyncError.record.mock.calls[0][0];
    expect(call.entityKey).toBe('1000667');
  });

  it('(w2-exhausted-record-payload) EXHAUSTED job: payload is the full event object', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 3, 3, null);

    await worker.onWorkerFailed(job, new Error('db error'));

    const call = sapSyncError.record.mock.calls[0][0];
    expect(call.payload).toBe(event);
  });

  it('(w2-transient-no-record) NON-EXHAUSTED failure: sapSyncError.record is NOT called', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 1, 3);
    const error = new Error('Transient network error');

    await worker.onWorkerFailed(job, error);

    expect(sapSyncError.record).not.toHaveBeenCalled();
  });
});
