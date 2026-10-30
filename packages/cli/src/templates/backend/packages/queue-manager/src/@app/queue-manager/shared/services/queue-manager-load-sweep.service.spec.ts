import type {
  QueueLoadFinishedJob,
  QueueLoadMeasurement,
} from '@app/queue-manager/domain/ports/index.js';
import type { Mock } from 'vitest';
import { QueueManagerLoadSweepService } from './queue-manager-load-sweep.service.js';

const MINUTE = 60_000;
const at = (time: string) => new Date(`2026-10-30T${time}:00.000Z`);

const finishedJob = (overrides: Partial<QueueLoadFinishedJob> = {}): QueueLoadFinishedJob => ({
  timestamp: 0,
  delay: 0,
  processedOn: 1_000,
  finishedOn: 31_000,
  attemptsMade: 1,
  stalledCount: 0,
  ...overrides,
});

const measurement = (
  queueName: string,
  overrides: Partial<QueueLoadMeasurement> = {},
): QueueLoadMeasurement => ({
  queueName,
  completed: [],
  failed: [],
  missingJobHashes: 0,
  counts: {
    latest: 0,
    active: 0,
    waiting: 0,
    waitingChildren: 0,
    prioritized: 0,
    completed: 0,
    failed: 0,
    delayed: 0,
    paused: 0,
  },
  workers: 1,
  isPaused: false,
  ...overrides,
});

interface HarnessOptions {
  queueNames?: string[];
  /** bucketEnd of the last stored row per queue; absent = first run. */
  lastBucketEnd?: Record<string, Date>;
  measurements?: Record<string, Partial<QueueLoadMeasurement>>;
  concurrency?: Record<string, number>;
  retention?: Record<string, object>;
}

function build(options: HarnessOptions = {}) {
  const queueNames = options.queueNames ?? ['alpha'];
  const reader = {
    measureQueueLoad: vi.fn(async (queueName: string) =>
      measurement(queueName, options.measurements?.[queueName]),
    ),
  };
  const findLast = {
    main: vi.fn(async (query: { where: { queueName: { eq: string } } }) => {
      const end = options.lastBucketEnd?.[query.where.queueName.eq];
      return end ? { bucketEnd: end.toISOString() } : null;
    }),
  };
  const create = { main: vi.fn().mockResolvedValue(undefined) };
  const concurrency = Object.fromEntries(
    queueNames.map((name) => [name, options.concurrency?.[name] ?? 1]),
  );

  const service = new QueueManagerLoadSweepService(
    queueNames,
    concurrency,
    (options.retention ?? {}) as never,
    reader,
    findLast as never,
    create as never,
  );
  return { service, reader, findLast, create };
}

const createdRows = (create: { main: Mock }) =>
  create.main.mock.calls.map(([payload]) => payload as Record<string, unknown>);

describe('QueueManagerLoadSweepService', () => {
  it('aligns the bucket end to the 5-minute clock and reads the first window of a queue back 5 min', async () => {
    const { service, reader, create } = build();

    await service.main(new Date('2026-10-30T10:07:31.250Z'));

    expect(reader.measureQueueLoad).toHaveBeenCalledWith('alpha', at('10:00'), at('10:05'));
    const [row] = createdRows(create);
    expect(row).toMatchObject({
      queueName: 'alpha',
      bucketStart: at('10:00').toISOString(),
      bucketEnd: at('10:05').toISOString(),
    });
  });

  it('starts the bucket at the bucket end of the last row, so buckets are continuous', async () => {
    const { service, reader, create } = build({ lastBucketEnd: { alpha: at('10:00') } });

    await service.main(at('10:06'));

    expect(reader.measureQueueLoad).toHaveBeenCalledWith('alpha', at('10:00'), at('10:05'));
    expect(createdRows(create)[0]).toMatchObject({ bucketStart: at('10:00').toISOString() });
  });

  it('writes ONE row spanning the whole gap after downtime, with the real duration as capacity', async () => {
    const { service, reader, create } = build({ lastBucketEnd: { alpha: at('09:30') } });

    await service.main(at('10:07'));

    expect(reader.measureQueueLoad).toHaveBeenCalledTimes(1);
    expect(reader.measureQueueLoad).toHaveBeenCalledWith('alpha', at('09:30'), at('10:05'));
    expect(create.main).toHaveBeenCalledTimes(1);
    expect(createdRows(create)[0]).toMatchObject({ slots: 1, capacityMs: 35 * MINUTE });
  });

  it('skips a queue whose last row already ends at this bucket end (late duplicate)', async () => {
    const { service, reader, create } = build({ lastBucketEnd: { alpha: at('10:05') } });

    await service.main(at('10:06'));

    expect(reader.measureQueueLoad).not.toHaveBeenCalled();
    expect(create.main).not.toHaveBeenCalled();
  });

  it('reads the last row of each queue by bucketStart descending', async () => {
    const { service, findLast } = build();

    await service.main(at('10:07'));

    expect(findLast.main).toHaveBeenCalledWith({
      where: { queueName: { eq: 'alpha' } },
      order: [{ field: 'bucketStart', dir: 'desc' }],
    });
  });

  it('inserts one row per registered queue, each with its own cursor', async () => {
    const { service, reader, create } = build({
      queueNames: ['alpha', 'beta'],
      lastBucketEnd: { beta: at('09:55') },
    });

    await service.main(at('10:05'));

    expect(reader.measureQueueLoad).toHaveBeenCalledWith('alpha', at('10:00'), at('10:05'));
    expect(reader.measureQueueLoad).toHaveBeenCalledWith('beta', at('09:55'), at('10:05'));
    expect(createdRows(create).map((row) => row.queueName)).toEqual(['alpha', 'beta']);
  });

  it('computes slots as declared concurrency x workers and capacity as slots x duration', async () => {
    const { service, create } = build({
      concurrency: { alpha: 2 },
      measurements: { alpha: { workers: 3 } },
    });

    await service.main(at('10:05'));

    expect(createdRows(create)[0]).toMatchObject({
      concurrency: 2,
      workers: 3,
      slots: 6,
      capacityMs: 6 * 5 * MINUTE,
    });
  });

  it('inserts a row with zero slots and zero capacity when no worker is connected', async () => {
    const { service, create } = build({
      concurrency: { alpha: 4 },
      measurements: { alpha: { workers: 0 } },
    });

    await service.main(at('10:05'));

    expect(createdRows(create)[0]).toMatchObject({
      concurrency: 4,
      workers: 0,
      slots: 0,
      capacityMs: 0,
    });
  });

  it('records the finished-job summary, the gauges and the pause flag of the measurement', async () => {
    const { service, create } = build({
      measurements: {
        alpha: {
          completed: [finishedJob(), finishedJob({ processedOn: 40_000, finishedOn: 70_000 })],
          failed: [finishedJob({ processedOn: 100_000, finishedOn: 120_000 })],
          isPaused: true,
          counts: {
            latest: 0,
            active: 1,
            waiting: 2,
            waitingChildren: 3,
            prioritized: 4,
            completed: 5,
            failed: 6,
            delayed: 7,
            paused: 8,
          },
        },
      },
    });

    await service.main(at('10:05'));

    expect(createdRows(create)[0]).toMatchObject({
      completedJobs: 2,
      completedBusyMs: 60_000,
      failedJobs: 1,
      failedBusyMs: 20_000,
      activeJobs: 1,
      waitingJobs: 2,
      waitingChildrenJobs: 3,
      prioritizedJobs: 4,
      retainedCompletedJobs: 5,
      retainedFailedJobs: 6,
      delayedJobs: 7,
      pausedJobs: 8,
      isPaused: true,
    });
  });

  it('flags possible retention loss from the queue retention policy', async () => {
    const { service, create } = build({
      retention: { alpha: { completed: { count: 2 } } },
      measurements: { alpha: { completed: [finishedJob(), finishedJob()] } },
    });

    await service.main(at('10:05'));

    expect(createdRows(create)[0]).toMatchObject({ hasPossibleRetentionLoss: true });
  });

  it('does not flag retention loss for a quiet queue', async () => {
    const { service, create } = build({
      retention: { alpha: { completed: { count: 1000 } } },
      measurements: { alpha: { completed: [finishedJob()] } },
    });

    await service.main(at('10:05'));

    expect(createdRows(create)[0]).toMatchObject({ hasPossibleRetentionLoss: false });
  });

  it('gives every row a distinct id', async () => {
    const { service, create } = build({ queueNames: ['alpha', 'beta'] });

    await service.main(at('10:05'));

    const ids = createdRows(create).map((row) => row.id);
    expect(new Set(ids).size).toBe(2);
  });
});
