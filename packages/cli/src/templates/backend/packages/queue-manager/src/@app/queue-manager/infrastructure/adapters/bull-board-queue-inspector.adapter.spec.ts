/**
 * Task 3.2 / 3.4 — BullBoardQueueInspectorAdapter maps bull-board results to Aurora DTOs.
 * TDD RED: fails until the adapter is implemented.
 *
 * HR-ACL-002 COMPLY: the adapter maps bull-board typings to our DTOs.
 * No `as unknown as` double-cast from bull-board shapes to the public contract.
 *
 * Design D3: build Queue by name + global connection, map results to DTOs.
 */
import { Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import type { Mock } from 'vitest';
import type {
  QueueManagerJobJson,
  QueueManagerQueueSummary,
  QueueManagerRedisStats,
} from '../../domain/ports/index.js';
import { BullBoardQueueInspectorAdapter } from './bull-board-queue-inspector.adapter.js';

// Minimal stubs for bull-board adapter methods — no real Redis connection needed.
const mockBullMQAdapterInstance = {
  getJobCounts: vi.fn(),
  isPaused: vi.fn(),
  getName: vi.fn(),
  getJobs: vi.fn(),
  getRedisInfo: vi.fn(),
  getJobLogs: vi.fn(),
  getMetrics: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
  empty: vi.fn(),
  obliterate: vi.fn(),
  promoteAll: vi.fn(),
  clean: vi.fn(),
  addJob: vi.fn(),
};

vi.mock('@bull-board/api/bullMQAdapter', () => ({
  // A regular `function`, not an arrow — see the `bullmq` mock below for why.
  BullMQAdapter: vi.fn().mockImplementation(function () {
    return mockBullMQAdapterInstance;
  }),
}));

vi.mock('bullmq', () => ({
  // A regular `function`, not an arrow: the adapter calls `new Queue(...)`, and unlike
  // Jest's mock functions, Vitest's `vi.fn()` delegates a `new` call straight to
  // `Reflect.construct` on the current implementation — an arrow function has no
  // `[[Construct]]` slot at all and throws "is not a constructor" (measured).
  Queue: vi.fn().mockImplementation(function (name: string) {
    return {
      name,
      close: vi.fn().mockResolvedValue(undefined),
    };
  }),
}));

describe('BullBoardQueueInspectorAdapter', () => {
  let adapter: BullBoardQueueInspectorAdapter;

  const fakeCounts = {
    latest: 0,
    active: 2,
    waiting: 5,
    'waiting-children': 1,
    prioritized: 0,
    completed: 100,
    failed: 3,
    delayed: 1,
    paused: 0,
  };

  const fakeRetention = {
    'orders-sync': {
      completed: { count: 1000, age: 604800 },
      failed: { count: 5000, age: 2592000 },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();

    adapter = new BullBoardQueueInspectorAdapter(
      ['orders-sync'], // injected via QUEUE_REGISTRY_AGGREGATOR_TOKEN
      { host: '127.0.0.1', port: 6379 }, // connection options
      fakeRetention,
    );
  });

  describe('getQueues — maps bull-board counts to QueueManagerQueueSummary[]', () => {
    it('returns a QueueManagerQueueSummary array with correct counts and paused flag', async () => {
      mockBullMQAdapterInstance.getJobCounts.mockResolvedValue(fakeCounts);
      mockBullMQAdapterInstance.isPaused.mockResolvedValue(false);
      mockBullMQAdapterInstance.getName.mockReturnValue('orders-sync');

      const queues: QueueManagerQueueSummary[] = await adapter.getQueues();

      expect(queues).toHaveLength(1);
      expect(queues[0].name).toBe('orders-sync');
      expect(queues[0].isPaused).toBe(false);
      expect(queues[0].counts.active).toBe(2);
      expect(queues[0].counts.waiting).toBe(5);
      expect(queues[0].counts.failed).toBe(3);
      expect(queues[0].counts.completed).toBe(100);
      // waitingChildren maps from 'waiting-children' key
      expect(queues[0].counts.waitingChildren).toBe(1);
    });
  });

  describe('paginateJobs — maps bull-board QueueJob[] to QueueManagerJobJson[]', () => {
    it('returns paginated jobs with correct field mapping', async () => {
      const fakeJobJson = {
        id: 'job-1',
        name: 'sync-business-partner',
        timestamp: 1700000000000,
        processedOn: 1700000001000,
        finishedOn: 1700000002000,
        attemptsMade: 1,
        failedReason: '',
        stacktrace: [],
        data: { partnerId: 'BP001' },
        returnvalue: { success: true },
        opts: { attempts: 3 },
        delay: 0,
        progress: 100,
      };

      const fakeJob = {
        toJSON: vi.fn().mockReturnValue(fakeJobJson),
      };

      mockBullMQAdapterInstance.getJobs.mockResolvedValue([fakeJob]);
      mockBullMQAdapterInstance.getJobCounts.mockResolvedValue(fakeCounts);

      const result = await adapter.paginateJobs('orders-sync', 'failed', 1, 20);

      expect(result.jobs).toHaveLength(1);
      const job: QueueManagerJobJson = result.jobs[0];
      expect(job.id).toBe('job-1');
      expect(job.name).toBe('sync-business-partner');
      expect(job.attemptsMade).toBe(1);
      expect(job.data).toEqual({ partnerId: 'BP001' });
      // returnValue maps from bull-board's returnvalue
      expect(job.returnValue).toEqual({ success: true });
    });
  });

  describe('getRedisStats — maps redis-info string to QueueManagerRedisStats', () => {
    it('parses the redis INFO string and maps to structured DTO', async () => {
      const fakeRedisInfo = [
        'redis_version:7.0.0',
        'redis_mode:standalone',
        'tcp_port:6379',
        'os:Linux 5.15.0',
        'uptime_in_seconds:86400',
        'used_memory:1024000',
        'maxmemory:4096000',
        'mem_fragmentation_ratio:1.2',
        'used_memory_peak:2048000',
        'connected_clients:10',
        'blocked_clients:0',
      ].join('\r\n');

      mockBullMQAdapterInstance.getRedisInfo.mockResolvedValue(fakeRedisInfo);

      const stats: QueueManagerRedisStats = await adapter.getRedisStats();

      expect(stats.version).toBe('7.0.0');
      expect(stats.memory.used).toBe(1024000);
      expect(stats.clients.connected).toBe(10);
    });
  });

  describe('getQueues — includes retention policy from injected map', () => {
    it('includes the retention policy for orders-sync in the queue summary', async () => {
      mockBullMQAdapterInstance.getJobCounts.mockResolvedValue(fakeCounts);
      mockBullMQAdapterInstance.isPaused.mockResolvedValue(false);
      mockBullMQAdapterInstance.getName.mockReturnValue('orders-sync');

      const queues: QueueManagerQueueSummary[] = await adapter.getQueues();

      expect(queues[0].retention).toEqual({
        completed: { count: 1000, age: 604800 },
        failed: { count: 5000, age: 2592000 },
      });
    });
  });

  describe('onApplicationShutdown — closes every underlying BullMQ Queue connection', () => {
    const queueNames = ['orders-sync', 'iam-audit', 'hub-notifications'];

    // The module-level `Queue` mock records every call, including the one the outer `beforeEach`
    // makes. Reading the results of THIS construction only keeps each test independent of how
    // many adapters were built before it.
    const buildAdapter = (): {
      adapter: BullBoardQueueInspectorAdapter;
      queues: { close: Mock }[];
    } => {
      const queueMock = Queue as unknown as Mock;
      const firstOwnCall = queueMock.mock.results.length;
      const adapter = new BullBoardQueueInspectorAdapter(
        queueNames,
        { host: '127.0.0.1', port: 6379 },
        fakeRetention,
      );
      const queues = queueMock.mock.results
        .slice(firstOwnCall)
        .map((result) => result.value as { close: Mock });
      return { adapter, queues };
    };

    it('closes each Queue created for the registered queue names', async () => {
      const { adapter: localAdapter, queues } = buildAdapter();

      await localAdapter.onApplicationShutdown();

      expect(queues).toHaveLength(queueNames.length);
      queues.forEach((queue) => {
        expect(queue.close).toHaveBeenCalledTimes(1);
      });
    });

    it('waits for every close to settle before resolving', async () => {
      const { adapter: localAdapter, queues } = buildAdapter();
      let releaseFirstClose!: () => void;
      queues[0].close.mockReturnValue(
        new Promise<void>((resolve) => {
          releaseFirstClose = resolve;
        }),
      );
      let settled = false;

      const shutdown = localAdapter.onApplicationShutdown().then(() => {
        settled = true;
      });
      await Promise.resolve();

      // Catches a fire-and-forget regression: without the await, `app.close()` returns while the
      // Redis sockets are still open — the exact hang this adapter's hook exists to prevent.
      expect(settled).toBe(false);
      releaseFirstClose();
      await shutdown;
    });

    it('closes the remaining queues when one close rejects', async () => {
      const { adapter: localAdapter, queues } = buildAdapter();
      const reason = new Error('redis went away');
      queues[0].close.mockRejectedValue(reason);
      const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

      // NestJS walks the shutdown hooks module by module with no try/catch, so letting this
      // rejection escape would skip the teardown of every module after this one.
      await expect(localAdapter.onApplicationShutdown()).resolves.toBeUndefined();

      queues.forEach((queue) => {
        expect(queue.close).toHaveBeenCalledTimes(1);
      });
      // Pins the name/outcome alignment: the warning must blame the queue that actually failed.
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(queueNames[0]), reason.stack);
      warn.mockRestore();
    });
  });
  describe('measureQueueLoad — the load reader port', () => {
    const bucketStart = new Date('2026-10-30T10:00:00.000Z');
    const bucketEnd = new Date('2026-10-30T10:05:00.000Z');

    // One Queue handle whose raw Redis client and gauges are fully scripted. The adapter must read
    // the sets by score and the hashes with ONE pipeline, never through Job.fromId.
    const buildLoadAdapter = () => {
      const pipeline = { hmget: vi.fn().mockReturnThis(), exec: vi.fn() };
      const client = { zrangebyscore: vi.fn(), pipeline: vi.fn().mockReturnValue(pipeline) };
      const fakeQueue = {
        name: 'orders-sync',
        getBackend: () => ({ client: Promise.resolve(client) }),
        keys: { completed: 'bull:orders-sync:completed', failed: 'bull:orders-sync:failed' },
        toKey: (id: string) => `bull:orders-sync:${id}`,
        getJobCounts: vi.fn().mockResolvedValue({
          active: 2,
          completed: 40,
          delayed: 1,
          failed: 3,
          paused: 0,
          prioritized: 4,
          waiting: 5,
          'waiting-children': 6,
        }),
        getWorkersCount: vi.fn().mockResolvedValue(2),
        isPaused: vi.fn().mockResolvedValue(true),
        close: vi.fn().mockResolvedValue(undefined),
      };
      vi.mocked(Queue).mockImplementationOnce(function () {
        return fakeQueue as never;
      });
      const loadAdapter = new BullBoardQueueInspectorAdapter(
        ['orders-sync'],
        { host: '127.0.0.1', port: 6379 },
        fakeRetention,
      );
      return { loadAdapter, client, pipeline, fakeQueue };
    };

    it('reads completed and failed by score with an exclusive start and an inclusive end', async () => {
      const { loadAdapter, client, pipeline } = buildLoadAdapter();
      client.zrangebyscore.mockResolvedValue([]);
      pipeline.exec.mockResolvedValue([]);

      await loadAdapter.measureQueueLoad('orders-sync', bucketStart, bucketEnd);

      expect(client.zrangebyscore).toHaveBeenCalledWith(
        'bull:orders-sync:completed',
        `(${bucketStart.getTime()}`,
        `${bucketEnd.getTime()}`,
      );
      expect(client.zrangebyscore).toHaveBeenCalledWith(
        'bull:orders-sync:failed',
        `(${bucketStart.getTime()}`,
        `${bucketEnd.getTime()}`,
      );
    });

    it('fetches the job hashes with one HMGET pipeline of the six timing fields', async () => {
      const { loadAdapter, client, pipeline } = buildLoadAdapter();
      client.zrangebyscore.mockImplementation((key: string) =>
        Promise.resolve(key.endsWith(':completed') ? ['1', '2'] : ['9']),
      );
      pipeline.exec.mockResolvedValue([
        [null, ['1', '0', '2', '3', '1', '0']],
        [null, ['1', '0', '2', '3', '1', '0']],
        [null, ['1', '0', '2', '3', '1', '0']],
      ]);

      await loadAdapter.measureQueueLoad('orders-sync', bucketStart, bucketEnd);

      expect(client.pipeline).toHaveBeenCalledTimes(1);
      expect(pipeline.exec).toHaveBeenCalledTimes(1);
      const fields = ['timestamp', 'delay', 'processedOn', 'finishedOn', 'atm', 'stc'];
      expect(pipeline.hmget.mock.calls).toEqual([
        ['bull:orders-sync:1', ...fields],
        ['bull:orders-sync:2', ...fields],
        ['bull:orders-sync:9', ...fields],
      ]);
    });

    it('parses the hash fields into finished-job DTOs, completed apart from failed', async () => {
      const { loadAdapter, client, pipeline } = buildLoadAdapter();
      client.zrangebyscore.mockImplementation((key: string) =>
        Promise.resolve(key.endsWith(':completed') ? ['1'] : ['9']),
      );
      pipeline.exec.mockResolvedValue([
        [null, ['1000', '250', '1400', '1900', '1', '0']],
        [null, ['2000', '0', '2100', '2600', '3', '2']],
      ]);

      const measurement = await loadAdapter.measureQueueLoad('orders-sync', bucketStart, bucketEnd);

      expect(measurement.completed).toEqual([
        {
          timestamp: 1000,
          delay: 250,
          processedOn: 1400,
          finishedOn: 1900,
          attemptsMade: 1,
          stalledCount: 0,
        },
      ]);
      expect(measurement.failed).toEqual([
        {
          timestamp: 2000,
          delay: 0,
          processedOn: 2100,
          finishedOn: 2600,
          attemptsMade: 3,
          stalledCount: 2,
        },
      ]);
    });

    it('reports the gauges from getJobCounts, getWorkersCount and isPaused', async () => {
      const { loadAdapter, client, pipeline } = buildLoadAdapter();
      client.zrangebyscore.mockResolvedValue([]);
      pipeline.exec.mockResolvedValue([]);

      const measurement = await loadAdapter.measureQueueLoad('orders-sync', bucketStart, bucketEnd);

      expect(measurement.queueName).toBe('orders-sync');
      expect(measurement.counts).toEqual({
        latest: 0,
        active: 2,
        waiting: 5,
        waitingChildren: 6,
        prioritized: 4,
        completed: 40,
        failed: 3,
        delayed: 1,
        paused: 0,
      });
      expect(measurement.workers).toBe(2);
      expect(measurement.isPaused).toBe(true);
    });

    it('counts a missing hash as retention loss and leaves it out of the jobs', async () => {
      const { loadAdapter, client, pipeline } = buildLoadAdapter();
      client.zrangebyscore.mockImplementation((key: string) =>
        Promise.resolve(key.endsWith(':completed') ? ['1', '2'] : []),
      );
      pipeline.exec.mockResolvedValue([
        [null, ['1000', '0', '1100', '1500', '1', '0']],
        [null, [null, null, null, null, null, null]],
      ]);

      const measurement = await loadAdapter.measureQueueLoad('orders-sync', bucketStart, bucketEnd);

      expect(measurement.completed).toHaveLength(1);
      expect(measurement.missingJobHashes).toBe(1);
    });

    it('does not open a pipeline when no job finished in the window', async () => {
      const { loadAdapter, client } = buildLoadAdapter();
      client.zrangebyscore.mockResolvedValue([]);

      const measurement = await loadAdapter.measureQueueLoad('orders-sync', bucketStart, bucketEnd);

      expect(client.pipeline).not.toHaveBeenCalled();
      expect(measurement.completed).toEqual([]);
      expect(measurement.failed).toEqual([]);
      expect(measurement.missingJobHashes).toBe(0);
    });

    it('rejects a queue that is not registered', async () => {
      const { loadAdapter } = buildLoadAdapter();

      await expect(
        loadAdapter.measureQueueLoad('phantom-queue', bucketStart, bucketEnd),
      ).rejects.toThrow('not registered');
    });
  });
});
