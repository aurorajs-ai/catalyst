import { QUEUE_LOAD_STATE } from '@app/queue-manager/queue-load-snapshot/shared/index.js';
import { QueueManagerGetQueueLoadService } from './queue-manager-get-queue-load.service.js';

const BUCKET_MS = 300_000;
const T0 = Date.parse('2026-10-30T09:05:00Z');

interface RowOptions {
  busyMs?: number;
  pending?: number;
  slots?: number;
  jobs?: number;
  retentionLoss?: boolean;
}

/** 13 rows, newest last; the first one is the 60-minute reference of the latest. */
const rows = (latest: RowOptions, reference: RowOptions = {}) =>
  Array.from({ length: 13 }, (_, index) => {
    const options = index === 12 ? latest : index === 0 ? reference : {};
    const slots = index === 12 ? (latest.slots ?? 1) : 1;
    return {
      bucketStart: new Date(T0 + (index - 1) * BUCKET_MS).toISOString(),
      bucketEnd: new Date(T0 + index * BUCKET_MS).toISOString(),
      completedJobs: latest.jobs ?? 10,
      failedJobs: 0,
      completedBusyMs: latest.busyMs ?? 0,
      failedBusyMs: 0,
      waitingJobs: options.pending ?? 0,
      prioritizedJobs: 0,
      slots,
      capacityMs: slots * BUCKET_MS,
      hasPossibleRetentionLoss: index === 12 ? (latest.retentionLoss ?? false) : false,
    };
  });

function build(snapshots: Record<string, ReturnType<typeof rows>>) {
  const getSnapshots = {
    main: vi.fn(async (query: { where: { queueName: { eq: string } } }) => {
      const queueRows = snapshots[query.where.queueName.eq] ?? [];
      // the real read returns the newest rows first
      return [...queueRows].reverse();
    }),
  };
  const service = new QueueManagerGetQueueLoadService(
    Object.keys(snapshots),
    getSnapshots as never,
  );
  return { service, getSnapshots };
}

describe('QueueManagerGetQueueLoadService', () => {
  it('reads the latest 13 rows of every registered queue, newest first', async () => {
    const { service, getSnapshots } = build({ alpha: rows({}), beta: rows({}) });

    await service.main();

    expect(getSnapshots.main).toHaveBeenCalledTimes(2);
    expect(getSnapshots.main).toHaveBeenCalledWith({
      where: { queueName: { eq: 'alpha' } },
      order: [{ field: 'bucketStart', dir: 'desc' }],
      limit: 13,
    });
  });

  it('returns one entry per registered queue, in registry order', async () => {
    const { service } = build({ alpha: rows({}), beta: rows({}) });

    const { queues } = await service.main();

    expect(queues.map((queue) => queue.queueName)).toEqual(['alpha', 'beta']);
  });

  it('computes occupancy, state, pending, drain time and slots from the rows', async () => {
    // 300 s busy per bucket on 1 slot = 100 %; 10 jobs per bucket of 30 s; pending 50 -> 90
    const { service } = build({ alpha: rows({ busyMs: 300_000, pending: 90 }, { pending: 50 }) });

    const {
      queues: [alpha],
    } = await service.main();

    expect(alpha).toEqual({
      queueName: 'alpha',
      measuredAt: new Date(T0 + 12 * BUCKET_MS),
      occupancy: 1,
      state: QUEUE_LOAD_STATE.SATURATED,
      pending: 90,
      isPendingGrowing: true,
      timeToDrainMs: 90 * 30_000,
      slots: 1,
      hasPossibleRetentionLoss: false,
    });
  });

  it('reports a draining full queue as BUSY, not SATURATED', async () => {
    const { service } = build({ alpha: rows({ busyMs: 300_000, pending: 30 }, { pending: 50 }) });

    const { queues } = await service.main();

    expect(queues[0].state).toBe(QUEUE_LOAD_STATE.BUSY);
  });

  it('carries the retention-loss flag of the latest row', async () => {
    const { service } = build({ alpha: rows({ retentionLoss: true }) });

    const { queues } = await service.main();

    expect(queues[0].hasPossibleRetentionLoss).toBe(true);
  });

  it('reports NO_WORKERS with a null occupancy when the latest row has no slots', async () => {
    const { service } = build({ alpha: rows({ slots: 0 }) });

    const { queues } = await service.main();

    expect(queues[0]).toMatchObject({
      occupancy: null,
      state: QUEUE_LOAD_STATE.NO_WORKERS,
      slots: 0,
      timeToDrainMs: null,
    });
  });

  it('returns null occupancy and state for a queue without rows', async () => {
    const { service } = build({ alpha: [] });

    const { queues, worst } = await service.main();

    expect(queues[0]).toEqual({
      queueName: 'alpha',
      measuredAt: null,
      occupancy: null,
      state: null,
      pending: 0,
      isPendingGrowing: false,
      timeToDrainMs: null,
      slots: 0,
      hasPossibleRetentionLoss: false,
    });
    expect(worst).toBeNull();
  });

  it('names the worst queue, never the average (nine idle queues and one at 90 %)', async () => {
    const idle = Object.fromEntries(
      Array.from({ length: 9 }, (_, index) => [`idle-${index}`, rows({ busyMs: 0 })]),
    );
    const { service } = build({ ...idle, hot: rows({ busyMs: 270_000 }) });

    const { worst } = await service.main();

    expect(worst?.queueName).toBe('hot');
    expect(worst?.occupancy).toBeCloseTo(0.9, 10);
  });

  it('leaves a queue without workers out of the worst-queue choice', async () => {
    const { service } = build({ stopped: rows({ slots: 0 }), alpha: rows({ busyMs: 30_000 }) });

    const { worst } = await service.main();

    expect(worst?.queueName).toBe('alpha');
  });
});
