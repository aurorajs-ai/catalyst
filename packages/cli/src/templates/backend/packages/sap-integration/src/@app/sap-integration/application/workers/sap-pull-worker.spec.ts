import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { sapPullPendingEvent } from '@bridges/sap-integration/sap-pull-record/index.js';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import type { Mock } from 'vitest';
import { SapPullStageError } from '../services/sap-pull-delta.js';
import { sapPullLockKey } from './sap-pull-lock.js';
import { SapPullJobPayload, SapPullWorker } from './sap-pull-worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

const SOURCE_ID = 'src-1';
const CODE = 'BusinessPartner';

interface Harness {
  worker: SapPullWorker;
  client: { query: Mock; release: Mock };
  db: { $client: { connect: Mock } };
  extractor: { extract: Mock };
  findSourceById: { main: Mock };
  eventEmitter: { emit: Mock };
  syncState: { updateSyncState: Mock };
  sapSyncError: { record: Mock };
}

function build(options: { lockAcquired?: boolean } = {}): Harness {
  const client = {
    query: vi.fn().mockResolvedValue({ rows: [{ acquired: options.lockAcquired !== false }] }),
    release: vi.fn(),
  };
  const db = { $client: { connect: vi.fn().mockResolvedValue(client) } };
  const extractor = { extract: vi.fn().mockResolvedValue(undefined) };
  const findSourceById = {
    main: vi.fn().mockResolvedValue({ id: SOURCE_ID, businessObjectCode: CODE }),
  };
  const eventEmitter = { emit: vi.fn() };
  const syncState = { updateSyncState: vi.fn().mockResolvedValue(undefined) };
  const sapSyncError = { record: vi.fn().mockResolvedValue(undefined) };
  const configService = { get: vi.fn().mockReturnValue('PRD-S4') };

  const worker = new SapPullWorker(
    db as never,
    extractor as never,
    findSourceById as never,
    eventEmitter as never,
    syncState as never,
    sapSyncError as never,
    configService as never,
  );

  return { worker, client, db, extractor, findSourceById, eventEmitter, syncState, sapSyncError };
}

const job = (attemptsMade = 0): Job<SapPullJobPayload> =>
  ({
    data: { sourceId: SOURCE_ID, __requestContext: JOB_ENVELOPE },
    attemptsMade,
    opts: { attempts: 3 },
  }) as never;

describe('SapPullWorker.process() — request context', () => {
  it('runs the extraction and the doorbell inside the context of the job envelope', async () => {
    const h = build();
    const observed: unknown[] = [];
    const read = () => ({
      correlationId: RequestContext.correlationId,
      actor: RequestContext.actor,
      tenants: [...RequestContext.tenants],
    });
    h.extractor.extract.mockImplementation(async () => {
      observed.push(read());
    });
    h.eventEmitter.emit.mockImplementation(() => {
      observed.push(read());
    });

    await h.worker.process(job());

    const expected = {
      correlationId: 'corr-job',
      actor: { kind: 'account', id: 'account-job' },
      tenants: ['tenant-job'],
    };
    expect(observed).toEqual([expected, expected]);
  });

  it('rejects a job without envelope: no lock, no client, no extraction', async () => {
    const h = build();

    await expect(
      h.worker.process({
        data: { sourceId: SOURCE_ID },
        attemptsMade: 0,
      } as Job<SapPullJobPayload>),
    ).rejects.toThrow(RequestContextEnvelopeMissingError);

    expect(h.db.$client.connect).not.toHaveBeenCalled();
    expect(h.extractor.extract).not.toHaveBeenCalled();
  });
});

describe('SapPullWorker.process()', () => {
  it('takes the per-source session lock on a dedicated client with the derived two-int key', async () => {
    const h = build();

    await h.worker.process(job());

    const [lockSql, params] = h.client.query.mock.calls[0];
    expect(lockSql).toContain('pg_try_advisory_lock($1, $2)');
    expect(lockSql).not.toContain('xact');
    expect(params).toEqual(sapPullLockKey(SOURCE_ID));
  });

  it('(a) lock not acquired: completes without extracting and without a doorbell', async () => {
    const h = build({ lockAcquired: false });

    await expect(h.worker.process(job())).resolves.toBeUndefined();

    expect(h.extractor.extract).not.toHaveBeenCalled();
    expect(h.eventEmitter.emit).not.toHaveBeenCalled();
    // Never unlock a lock that was not taken; the client still goes back to the pool.
    expect(h.client.query).toHaveBeenCalledTimes(1);
    expect(h.client.release).toHaveBeenCalledTimes(1);
    expect(h.client.release).toHaveBeenCalledWith(undefined);
  });

  it('(b) success: extract, doorbell once, unlock with the same key, release; in that order', async () => {
    const h = build();

    await h.worker.process(job());

    expect(h.extractor.extract).toHaveBeenCalledWith(SOURCE_ID);
    expect(h.eventEmitter.emit).toHaveBeenCalledTimes(1);
    expect(h.eventEmitter.emit).toHaveBeenCalledWith(sapPullPendingEvent(CODE));

    const [unlockSql, unlockParams] = h.client.query.mock.calls[1];
    expect(unlockSql).toContain('pg_advisory_unlock($1, $2)');
    expect(unlockParams).toEqual(sapPullLockKey(SOURCE_ID));

    const extractAt = h.extractor.extract.mock.invocationCallOrder[0];
    const bellAt = h.eventEmitter.emit.mock.invocationCallOrder[0];
    const unlockAt = h.client.query.mock.invocationCallOrder[1];
    const releaseAt = h.client.release.mock.invocationCallOrder[0];
    expect(extractAt).toBeLessThan(bellAt);
    expect(bellAt).toBeLessThan(unlockAt);
    expect(unlockAt).toBeLessThan(releaseAt);
    expect(h.client.release).toHaveBeenCalledWith(undefined);
  });

  it('(c) failure: rethrows the same error, still rings the doorbell once and unlocks', async () => {
    const h = build();
    const boom = new SapPullStageError(SapIntegrationSapSyncErrorStageEnum.FETCH, 'sap down');
    h.extractor.extract.mockRejectedValue(boom);

    await expect(h.worker.process(job())).rejects.toBe(boom);

    expect(h.eventEmitter.emit).toHaveBeenCalledTimes(1);
    expect(h.eventEmitter.emit).toHaveBeenCalledWith(sapPullPendingEvent(CODE));
    expect(h.client.query).toHaveBeenCalledTimes(2);
    expect(h.client.query.mock.calls[1][0]).toContain('pg_advisory_unlock');
    expect(h.client.release).toHaveBeenCalledTimes(1);
  });

  it('(d) destroys the client when the unlock query fails, instead of pooling a session that may hold the lock', async () => {
    const h = build();
    const unlockFailure = new Error('connection reset');
    h.client.query
      .mockResolvedValueOnce({ rows: [{ acquired: true }] })
      .mockRejectedValueOnce(unlockFailure);

    await expect(h.worker.process(job())).rejects.toBe(unlockFailure);

    expect(h.client.release).toHaveBeenCalledTimes(1);
    expect(h.client.release).toHaveBeenCalledWith(unlockFailure);
  });

  it('(e) the extraction error wins over an unlock failure, and the client is still destroyed', async () => {
    const h = build();
    const boom = new Error('extraction failed');
    const unlockFailure = new Error('connection reset');
    h.extractor.extract.mockRejectedValue(boom);
    h.client.query
      .mockResolvedValueOnce({ rows: [{ acquired: true }] })
      .mockRejectedValueOnce(unlockFailure);

    await expect(h.worker.process(job())).rejects.toBe(boom);

    expect(h.client.release).toHaveBeenCalledWith(unlockFailure);
  });

  it('(f) a source that no longer exists rings no doorbell (there is no code to name it)', async () => {
    const h = build();
    h.findSourceById.main.mockResolvedValue(null);

    await h.worker.process(job());

    expect(h.eventEmitter.emit).not.toHaveBeenCalled();
    expect(h.client.query).toHaveBeenCalledTimes(2);
  });

  it('(f2) a failing doorbell lookup still unlocks before the error surfaces, so no pooled session keeps the lock', async () => {
    const h = build();
    const lookupFailure = new Error('db blip');
    h.findSourceById.main.mockRejectedValue(lookupFailure);

    await expect(h.worker.process(job())).rejects.toBe(lookupFailure);

    expect(h.client.query).toHaveBeenCalledTimes(2);
    expect(h.client.query.mock.calls[1][0]).toContain('pg_advisory_unlock');
    expect(h.client.release).toHaveBeenCalledWith(undefined);
  });

  it('(f3) the extraction error wins over a failing doorbell, and the lock is still released', async () => {
    const h = build();
    const boom = new Error('extraction failed');
    h.extractor.extract.mockRejectedValue(boom);
    h.eventEmitter.emit.mockImplementation(() => {
      throw new Error('listener threw');
    });

    await expect(h.worker.process(job())).rejects.toBe(boom);

    expect(h.client.query.mock.calls[1][0]).toContain('pg_advisory_unlock');
  });
});

describe('SapPullWorker.onWorkerFailed()', () => {
  it('records the failure inside the context of the job envelope', async () => {
    const h = build();
    const contexts: unknown[] = [];
    const observeContext = async () => {
      contexts.push({
        correlationId: RequestContext.correlationId,
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
      });
    };
    h.findSourceById.main.mockImplementation(async () => {
      await observeContext();
      return { id: SOURCE_ID, businessObjectCode: CODE };
    });
    h.syncState.updateSyncState.mockImplementation(observeContext);
    h.sapSyncError.record.mockImplementation(observeContext);

    await h.worker.onWorkerFailed(job(3), new Error('sap down'));

    const jobContext = {
      correlationId: 'corr-job',
      actor: { kind: 'account', id: 'account-job' },
      tenants: ['tenant-job'],
    };
    expect(contexts).toEqual([jobContext, jobContext, jobContext]);
  });

  it('(k2) a failure of the handler itself is logged with the source id and both messages, and never rejects', async () => {
    const logged = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const h = build();
    h.findSourceById.main.mockRejectedValue(new Error('db down'));

    await expect(h.worker.onWorkerFailed(job(3), new Error('sap down'))).resolves.toBeUndefined();

    expect(logged).toHaveBeenCalledTimes(1);
    const message = String(logged.mock.calls[0][0]);
    expect(message).toContain(SOURCE_ID);
    expect(message).toContain('db down');
    expect(message).toContain('sap down');
    logged.mockRestore();
  });

  it('(g) last attempt: marks the cycle failed and records one POLLING error with the stage of the tagged error', async () => {
    const h = build();
    const error = new SapPullStageError(
      SapIntegrationSapSyncErrorStageEnum.FETCH,
      'Reading pass A: 503',
    );

    await h.worker.onWorkerFailed(job(3), error);

    expect(h.syncState.updateSyncState).toHaveBeenCalledWith('PRD-S4', CODE, false);
    expect(h.sapSyncError.record).toHaveBeenCalledTimes(1);
    expect(h.sapSyncError.record).toHaveBeenCalledWith(
      expect.objectContaining({
        source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
        stage: SapIntegrationSapSyncErrorStageEnum.FETCH,
        entityType: CODE,
        entityKey: null,
        errorMessage: 'Reading pass A: 503',
        connectionId: 'PRD-S4',
      }),
    );
  });

  it('(h) a PROJECT-tagged error is recorded as PROJECT', async () => {
    const h = build();

    await h.worker.onWorkerFailed(
      job(3),
      new SapPullStageError(SapIntegrationSapSyncErrorStageEnum.PROJECT, 'storing failed'),
    );

    expect(h.sapSyncError.record).toHaveBeenCalledWith(
      expect.objectContaining({ stage: SapIntegrationSapSyncErrorStageEnum.PROJECT }),
    );
  });

  it('(i) an untagged error (lock or connection failure, outside the extractor) is recorded as PROJECT', async () => {
    const h = build();

    await h.worker.onWorkerFailed(job(3), new Error('pool exhausted'));

    expect(h.sapSyncError.record).toHaveBeenCalledWith(
      expect.objectContaining({ stage: SapIntegrationSapSyncErrorStageEnum.PROJECT }),
    );
  });

  it('(j) a retryable failure records nothing and touches no counter', async () => {
    const h = build();

    await h.worker.onWorkerFailed(
      job(2),
      new SapPullStageError(SapIntegrationSapSyncErrorStageEnum.FETCH, 'sap down'),
    );

    expect(h.sapSyncError.record).not.toHaveBeenCalled();
    expect(h.syncState.updateSyncState).not.toHaveBeenCalled();
  });

  it('(k) a job removed with its source on the last attempt records nothing instead of inventing an entity type', async () => {
    const h = build();
    h.findSourceById.main.mockResolvedValue(null);

    await h.worker.onWorkerFailed(job(3), new Error('boom'));

    expect(h.sapSyncError.record).not.toHaveBeenCalled();
    expect(h.syncState.updateSyncState).not.toHaveBeenCalled();
  });
});
