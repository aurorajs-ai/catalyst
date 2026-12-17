/**
 * TDD — W6 Phase 8.1 + W2 Phase 3.1 + fix-sap-event-log-attempt-semantics
 *
 * Tests the dispatch logic of SapSyncWorker directly (NOT via the full NestJS
 * TestingModule with the real @Processor decorator), so this unit test needs no
 * real BullMQ/Redis connection.
 *
 * Strategy: instantiate SapSyncWorker with manually constructed mock deps and
 * call dispatch() / onWorkerFailed() directly.
 *
 * BullMQ attemptsMade semantics (verified from bullmq@6.5.1 source):
 *  - Inside process(job): attemptsMade reflects prior completed attempts
 *    (i.e., 0 on first attempt, 1 after first retry, etc.) because moveToCompleted
 *    increments it AFTER process() returns. To get the 1-indexed human count we
 *    pass job.attemptsMade + 1 into dispatch().
 *  - Inside onWorkerFailed: moveToFailed increments attemptsMade BEFORE emitting
 *    'failed', so job.attemptsMade is already the real count (1-indexed) when the
 *    hook fires. No adjustment needed — pass job.attemptsMade directly.
 */
import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import type {
  SapEvent,
  SapEventProjector,
  SapFetchSpec,
} from '@bridges/sap-integration/sap-event/index.js';
import { Job } from 'bullmq';
import type { Mock } from 'vitest';
import type { EventLogService } from '../services/event-log.service.js';
import type { SapSyncErrorService } from '../services/sap-sync-error.service.js';
import type { SyncStateService } from '../services/sync-state.service.js';
import { SapSyncJobPayload, SapSyncWorker } from './sap-sync-worker.js';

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

const FAILED_JOB_ENVELOPE = {
  correlationId: 'corr-failed-job',
  actor: { kind: 'account', id: 'account-failed-job' },
  impersonatedBy: null,
  tenants: ['tenant-failed-job'],
} as const;

function makeFailedJob(
  event: SapEvent,
  attemptsMade: number,
  maxAttempts: number,
  connectionId: string | null = null,
): Job<SapSyncJobPayload> {
  const stub: Partial<Job<SapSyncJobPayload>> & { opts: { attempts: number } } = {
    data: { event, connectionId, __requestContext: FAILED_JOB_ENVELOPE } as SapSyncJobPayload,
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
    fetchSpec: vi.fn().mockReturnValue(fetchSpec),
    project: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined),
  };
  return projector;
}

// ---------------------------------------------------------------------------
// Mock KeyedHandlerRegistry (minimal shape — only resolveAll is used by worker)
// ---------------------------------------------------------------------------

interface MockRegistry {
  resolveAll: Mock<(code: string) => SapEventProjector[]>;
}

function makeRegistry(projectors: SapEventProjector[]): MockRegistry {
  return { resolveAll: vi.fn().mockReturnValue(projectors) };
}

// ---------------------------------------------------------------------------
// Factory: build a worker with mock deps (no real BullMQ/Redis connection)
// ---------------------------------------------------------------------------

function buildWorker(
  registry: MockRegistry,
  sap: { fetch: Mock },
  eventLog: Partial<EventLogService>,
  syncState: Partial<SyncStateService>,
  sapSyncError: Partial<SapSyncErrorService> = { record: vi.fn().mockResolvedValue(undefined) },
): SapSyncWorker {
  // Direct instantiation avoids wiring a real @Processor/BullMQ worker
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

describe('SapSyncWorker — process() request context', () => {
  const ENVELOPE = {
    correlationId: 'corr-job',
    actor: { kind: 'account', id: 'account-job' },
    impersonatedBy: null,
    tenants: ['tenant-job'],
  } as const;
  const EVENT_TYPE = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1';

  const build = () => {
    const projector = makeProjector([EVENT_TYPE]);
    const sap = { fetch: vi.fn().mockResolvedValue({ BusinessPartner: '1000667' }) };
    const eventLog = {
      markProcessed: vi.fn().mockResolvedValue(undefined),
      markDeadLettered: vi.fn().mockResolvedValue(undefined),
    };
    const syncState = { updateSyncState: vi.fn().mockResolvedValue(undefined) };
    const worker = buildWorker(makeRegistry([projector]), sap, eventLog, syncState);
    return { worker, projector, sap };
  };

  const jobOf = (data: Record<string, unknown>) =>
    ({
      data,
      attemptsMade: 0,
      id: 'job-1',
      opts: { attempts: 3 },
    }) as unknown as Job<SapSyncJobPayload>;

  it('projects the event inside the context of the job envelope', async () => {
    const { worker, projector } = build();
    const observed: unknown[] = [];
    vi.mocked(projector.project).mockImplementation(async () => {
      observed.push({
        correlationId: RequestContext.correlationId,
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
      });
    });

    await worker.process(
      jobOf({ event: makeEvent(EVENT_TYPE), connectionId: null, __requestContext: ENVELOPE }),
    );

    expect(observed).toEqual([
      {
        correlationId: 'corr-job',
        actor: { kind: 'account', id: 'account-job' },
        tenants: ['tenant-job'],
      },
    ]);
  });

  it('rejects a job without envelope: nothing is fetched nor projected', async () => {
    const { worker, projector, sap } = build();

    await expect(
      worker.process(jobOf({ event: makeEvent(EVENT_TYPE), connectionId: null })),
    ).rejects.toThrow(RequestContextEnvelopeMissingError);

    expect(sap.fetch).not.toHaveBeenCalled();
    expect(projector.project).not.toHaveBeenCalled();
  });
});

describe('SapSyncWorker — dispatch()', () => {
  let sap: { fetch: Mock };
  let eventLog: { markProcessed: Mock; markDeadLettered: Mock };
  let syncState: { updateSyncState: Mock };

  beforeEach(() => {
    vi.clearAllMocks();
    sap = { fetch: vi.fn().mockResolvedValue({ BusinessPartner: '1000667' }) };
    eventLog = {
      markProcessed: vi.fn().mockResolvedValue(undefined),
      markDeadLettered: vi.fn().mockResolvedValue(undefined),
    };
    syncState = { updateSyncState: vi.fn().mockResolvedValue(undefined) };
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
    // Task 1.3: markProcessed receives (eventId, attemptsMade) — default param seam = 1
    expect(eventLog.markProcessed).toHaveBeenCalledWith('evt-001', 1);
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

    // Task 1.3: markProcessed receives (eventId, attempts) — default param seam gives attempts=1
    expect(eventLog.markProcessed).toHaveBeenCalledWith('evt-001', 1);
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
  // Task 1.3: Success path threads attemptsMade from process(job) via dispatch()
  // -------------------------------------------------------------------------

  it('(task-1.3-success-first-attempt) dispatch with attemptsMade=1 (first attempt): markProcessed(eventId, 1)', async () => {
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    const registry = makeRegistry([p1]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    // process(job) passes job.attemptsMade + 1 → dispatch(event, connectionId, 1)
    await worker.dispatch(event, null, 1);

    expect(eventLog.markProcessed).toHaveBeenCalledWith('evt-001', 1);
  });

  it('(task-1.3-success-after-retry) dispatch with attemptsMade=3 (succeeded after 2 retries): markProcessed(eventId, 3)', async () => {
    const p1 = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    const registry = makeRegistry([p1]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    // Simulates: job had 2 prior failures (attemptsMade=2 before dispatch), process passes +1=3
    await worker.dispatch(event, null, 3);

    expect(eventLog.markProcessed).toHaveBeenCalledWith('evt-001', 3);
  });

  // -------------------------------------------------------------------------
  // Task 1.4: Transient failure — no EventLog write
  // -------------------------------------------------------------------------

  it('(task-1.4-transient-no-write) Transient failure (non-exhausted): EventLog row stays untouched', async () => {
    // A transient failure means process() throws — BullMQ retries without calling onWorkerFailed
    // until the attempt is done. In our direct-call test model this is verified by:
    // (1) dispatch() throws → markProcessed NOT called
    // (2) onWorkerFailed called with attemptsMade < maxAttempts → markDeadLettered NOT called
    const projector = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    (projector.project as Mock).mockRejectedValue(new Error('Transient DB error'));
    const registry = makeRegistry([projector]);
    const worker = buildWorker(registry, sap, eventLog, syncState);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    // Transient: dispatch() throws → no markProcessed
    await expect(worker.dispatch(event, null, 1)).rejects.toThrow('Transient DB error');
    expect(eventLog.markProcessed).not.toHaveBeenCalled();

    // Transient: onWorkerFailed with attemptsMade=1 < maxAttempts=3 → no markDeadLettered
    const job = makeFailedJob(event, 1, 3, null);
    await worker.onWorkerFailed(job, new Error('Transient DB error'));
    expect(eventLog.markDeadLettered).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Scenario (f): project() throw propagates out of dispatch()
  // -------------------------------------------------------------------------

  it('(f) project() throw propagates out of dispatch() so BullMQ can retry', async () => {
    const projector = makeProjector(['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1']);
    (projector.project as Mock).mockRejectedValue(new Error('Sequelize connection lost'));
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
  let sap: { fetch: Mock };
  let eventLog: { markProcessed: Mock; markDeadLettered: Mock };
  let syncState: { updateSyncState: Mock };
  let sapSyncError: { record: Mock };

  beforeEach(() => {
    vi.clearAllMocks();
    sap = { fetch: vi.fn() };
    eventLog = {
      markProcessed: vi.fn().mockResolvedValue(undefined),
      markDeadLettered: vi.fn().mockResolvedValue(undefined),
    };
    syncState = { updateSyncState: vi.fn().mockResolvedValue(undefined) };
    sapSyncError = { record: vi.fn().mockResolvedValue(undefined) };
  });

  it('records the failure inside the context of the job envelope', async () => {
    const contexts: unknown[] = [];
    const observeContext = async () => {
      contexts.push({
        correlationId: RequestContext.correlationId,
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
      });
    };
    eventLog.markDeadLettered.mockImplementation(observeContext);
    syncState.updateSyncState.mockImplementation(observeContext);
    sapSyncError.record.mockImplementation(observeContext);
    const worker = buildWorker(makeRegistry([]), sap, eventLog, syncState, sapSyncError);

    await worker.onWorkerFailed(
      makeFailedJob(makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1'), 3, 3),
      new Error('exhausted'),
    );

    const jobContext = {
      correlationId: FAILED_JOB_ENVELOPE.correlationId,
      actor: FAILED_JOB_ENVELOPE.actor,
      tenants: [...FAILED_JOB_ENVELOPE.tenants],
    };
    expect(contexts).toEqual([jobContext, jobContext, jobContext]);
  });

  it('(e-exhausted) EXHAUSTED job (attemptsMade=3, opts.attempts=3): calls markDeadLettered(eventId, 3) + updateSyncState(null, _, false)', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    const job = makeFailedJob(event, 3, 3, null);
    const error = new Error('SAP 429 throttle limit exceeded');

    await worker.onWorkerFailed(job, error);

    // Task 1.2: markDeadLettered receives real attemptsMade=3 (not +1 flag)
    expect(eventLog.markDeadLettered).toHaveBeenCalledWith('evt-001', 3);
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

    // Task 1.2: real attempts count threaded
    expect(eventLog.markDeadLettered).toHaveBeenCalledWith('evt-001', 3);
    expect(syncState.updateSyncState).toHaveBeenCalledWith(
      'conn-uuid-xyz',
      'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
      false,
    );
  });

  it('(e-exhausted-5-attempts) EXHAUSTED job with 5 max attempts: markDeadLettered receives 5', async () => {
    const registry = makeRegistry([]);
    const worker = buildWorker(registry, sap, eventLog, syncState, sapSyncError);

    const event = makeEvent('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
    // BullMQ has already incremented attemptsMade to 5 when onWorkerFailed fires
    const job = makeFailedJob(event, 5, 5, null);

    await worker.onWorkerFailed(job, new Error('exhausted after 5'));

    expect(eventLog.markDeadLettered).toHaveBeenCalledWith('evt-001', 5);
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
