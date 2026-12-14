import { RequestContext } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalMailboxIngestionScheduler } from './business-partner-portal-mailbox-ingestion.scheduler.js';

const ENABLED = 'BPP_MAILBOX_INGESTION_ENABLED';
const CRON = 'BPP_MAILBOX_INGESTION_CRON';

describe('BusinessPartnerPortalMailboxIngestionScheduler', () => {
  const originalEnv = { enabled: process.env[ENABLED], cron: process.env[CRON] };

  afterEach(() => {
    for (const [key, value] of [
      [ENABLED, originalEnv.enabled],
      [CRON, originalEnv.cron],
    ] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  // Every collaborator call lands here, in order, so "inside the lock" is a real position.
  const calls: string[] = [];
  let lockAcquired: boolean;
  let legalEntities: { id: string }[];
  let inFlightJobs: { data: { legalEntityId: string } }[];

  const tx = { execute: vi.fn() };
  const db = { transaction: vi.fn() };
  const queue = { add: vi.fn(), getJobs: vi.fn() };
  const getLegalEntitiesService = { main: vi.fn() };

  let scheduler: BusinessPartnerPortalMailboxIngestionScheduler;

  beforeEach(() => {
    calls.length = 0;
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    lockAcquired = true;
    legalEntities = [{ id: 'le-1' }, { id: 'le-2' }];
    inFlightJobs = [];

    tx.execute.mockImplementation(async () => {
      calls.push('lock');
      return { rows: [{ acquired: lockAcquired }] };
    });
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      calls.push('transaction:start');
      const result = await callback(tx);
      calls.push('transaction:end');
      return result;
    });
    getLegalEntitiesService.main.mockImplementation(async () => {
      calls.push('read-entities');
      return legalEntities;
    });
    queue.getJobs.mockImplementation(async () => inFlightJobs);
    queue.add.mockImplementation(async (_name: string, data: { legalEntityId: string }) => {
      calls.push(`enqueue:${data.legalEntityId}`);
    });

    scheduler = new BusinessPartnerPortalMailboxIngestionScheduler(
      db as never,
      queue as never,
      getLegalEntitiesService as never,
    );
  });

  describe(`when ${ENABLED} is not "true"`, () => {
    it('does nothing: no lock, no read, no job', async () => {
      delete process.env[ENABLED];

      await scheduler.run();

      expect(db.transaction).not.toHaveBeenCalled();
      expect(getLegalEntitiesService.main).not.toHaveBeenCalled();
      expect(queue.add).not.toHaveBeenCalled();
    });
  });

  describe('when enabled', () => {
    beforeEach(() => {
      process.env[ENABLED] = 'true';
    });

    it('carries the cron context in each job data under __requestContext', async () => {
      await scheduler.run();

      const jobs = queue.add.mock.calls.map(([, data]) => data);
      expect(jobs).toHaveLength(2);
      for (const data of jobs) {
        expect(data).toMatchObject({
          __requestContext: {
            correlationId: expect.any(String),
            actor: { kind: 'system', id: 'business-partner-portal.mailbox-ingestion' },
            impersonatedBy: null,
            tenants: [],
          },
        });
      }
      expect(jobs[0].__requestContext.correlationId).toBe(jobs[1].__requestContext.correlationId);
    });

    it('runs under its declared system actor when called with no context open', async () => {
      const observed: unknown[] = [];
      db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
        observed.push({
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
          correlationId: RequestContext.correlationId,
        });
        return callback(tx);
      });

      await scheduler.run();
      await scheduler.run();

      expect(observed).toEqual([
        {
          actor: { kind: 'system', id: 'business-partner-portal.mailbox-ingestion' },
          tenants: [],
          correlationId: expect.any(String),
        },
        {
          actor: { kind: 'system', id: 'business-partner-portal.mailbox-ingestion' },
          tenants: [],
          correlationId: expect.any(String),
        },
      ]);
      const [first, second] = observed as { correlationId: string }[];
      expect(first.correlationId).not.toBe(second.correlationId);
    });

    it('reads the legal entities on the same transaction that holds the lock (no second pooled connection)', async () => {
      await scheduler.run();

      expect(getLegalEntitiesService.main).toHaveBeenCalledWith(expect.anything(), undefined, {
        repositoryOptions: { transaction: tx },
      });
    });

    it('enqueues ONE job per active legal entity with a SAP code and a mailbox, each in its own job', async () => {
      await scheduler.run();

      expect(getLegalEntitiesService.main).toHaveBeenCalledWith(
        {
          where: {
            and: [
              { isActive: { eq: true } },
              { externalId: { isNull: false } },
              { mailboxId: { isNull: false } },
            ],
          },
        },
        undefined,
        { repositoryOptions: { transaction: tx } },
      );
      expect(queue.add).toHaveBeenCalledTimes(2);
      expect(queue.add.mock.calls.map(([name, data]) => [name, data])).toEqual([
        ['ingest', { legalEntityId: 'le-1', __requestContext: expect.any(Object) }],
        ['ingest', { legalEntityId: 'le-2', __requestContext: expect.any(Object) }],
      ]);
    });

    it('derives the job id from the legal entity AND the tick, so every tick is a new job', async () => {
      vi.useFakeTimers();
      try {
        vi.setSystemTime(new Date('2026-10-09T10:15:20Z'));
        await scheduler.run();
        vi.setSystemTime(new Date('2026-10-09T10:30:05Z'));
        await scheduler.run();
      } finally {
        vi.useRealTimers();
      }

      const jobIds = queue.add.mock.calls.map(([, , options]) => options.jobId);
      expect(jobIds).toHaveLength(4);
      expect(new Set(jobIds).size).toBe(4);
      expect(jobIds[0]).toContain('le-1');
      expect(jobIds[1]).toContain('le-2');
      // BullMQ rejects custom ids that contain ":".
      for (const jobId of jobIds) expect(jobId).not.toContain(':');
    });

    it('does not enqueue a legal entity whose previous job is still waiting or running', async () => {
      inFlightJobs = [{ data: { legalEntityId: 'le-1' } }];

      await scheduler.run();

      expect(queue.getJobs).toHaveBeenCalledWith(['active', 'waiting', 'delayed', 'prioritized']);
      expect(queue.add.mock.calls.map(([, data]) => data.legalEntityId)).toEqual(['le-2']);
    });

    it('keeps enqueuing the others when one job cannot be added', async () => {
      queue.add.mockImplementation(async (_name: string, data: { legalEntityId: string }) => {
        if (data.legalEntityId === 'le-1') throw new Error('redis hiccup');
        calls.push(`enqueue:${data.legalEntityId}`);
      });

      await scheduler.run();

      expect(calls).toContain('enqueue:le-2');
    });

    it('reads and enqueues INSIDE the advisory-lock transaction', async () => {
      await scheduler.run();

      expect(calls).toEqual([
        'transaction:start',
        'lock',
        'read-entities',
        'enqueue:le-1',
        'enqueue:le-2',
        'transaction:end',
      ]);
      expect(tx.execute).toHaveBeenCalledTimes(1);
    });

    it('enqueues nothing when another replica holds the lock', async () => {
      lockAcquired = false;

      await scheduler.run();

      expect(getLegalEntitiesService.main).not.toHaveBeenCalled();
      expect(queue.add).not.toHaveBeenCalled();
    });
  });

  describe('the interval (acceptance criterion 1)', () => {
    const readCron = async (): Promise<unknown> => {
      vi.resetModules();
      const { BusinessPartnerPortalMailboxIngestionScheduler: Fresh } =
        await import('./business-partner-portal-mailbox-ingestion.scheduler.js');
      return Reflect.getMetadata('SCHEDULE_CRON_OPTIONS', Fresh.prototype.run);
    };

    it(`takes the cron expression from ${CRON}`, async () => {
      process.env[CRON] = '*/5 * * * *';

      expect(await readCron()).toMatchObject({ cronTime: '*/5 * * * *' });
    });

    it('falls back to every 15 minutes when the variable is absent', async () => {
      delete process.env[CRON];

      expect(await readCron()).toMatchObject({ cronTime: '*/15 * * * *' });
    });
  });
});
