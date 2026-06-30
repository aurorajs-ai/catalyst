/**
 * Task 3.2 / 3.4 — BullBoardQueueInspectorAdapter maps bull-board results to Aurora DTOs.
 * TDD RED: fails until the adapter is implemented.
 *
 * HR-ACL-001 COMPLY: the adapter maps bull-board typings to our DTOs.
 * No `as unknown as` double-cast from bull-board shapes to the public contract.
 *
 * Design D3: build Queue by name + global connection, map results to DTOs.
 */
import type {
  QueueManagerJobJson,
  QueueManagerQueueSummary,
  QueueManagerRedisStats,
} from '../../domain/ports';
import { BullBoardQueueInspectorAdapter } from './bull-board-queue-inspector.adapter';

// Minimal stubs for bull-board adapter methods — no real Redis connection needed.
const mockBullMQAdapterInstance = {
  getJobCounts: jest.fn(),
  isPaused: jest.fn(),
  getName: jest.fn(),
  getJobs: jest.fn(),
  getRedisInfo: jest.fn(),
  getJobLogs: jest.fn(),
  getMetrics: jest.fn(),
  pause: jest.fn(),
  resume: jest.fn(),
  empty: jest.fn(),
  obliterate: jest.fn(),
  promoteAll: jest.fn(),
  clean: jest.fn(),
  addJob: jest.fn(),
};

jest.mock('@bull-board/api/bullMQAdapter', () => ({
  BullMQAdapter: jest.fn().mockImplementation(() => mockBullMQAdapterInstance),
}));

jest.mock('bullmq', () => ({
  Queue: jest.fn().mockImplementation(() => ({
    name: 'sap-sync',
  })),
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
    'sap-sync': { completed: { count: 1000, age: 604800 }, failed: { count: 5000, age: 2592000 } },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    adapter = new BullBoardQueueInspectorAdapter(
      ['sap-sync'], // injected via QUEUE_REGISTRY_AGGREGATOR_TOKEN
      { host: '127.0.0.1', port: 6379 }, // connection options
      fakeRetention,
    );
  });

  describe('getQueues — maps bull-board counts to QueueManagerQueueSummary[]', () => {
    it('returns a QueueManagerQueueSummary array with correct counts and paused flag', async () => {
      mockBullMQAdapterInstance.getJobCounts.mockResolvedValue(fakeCounts);
      mockBullMQAdapterInstance.isPaused.mockResolvedValue(false);
      mockBullMQAdapterInstance.getName.mockReturnValue('sap-sync');

      const queues: QueueManagerQueueSummary[] = await adapter.getQueues();

      expect(queues).toHaveLength(1);
      expect(queues[0].name).toBe('sap-sync');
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
        toJSON: jest.fn().mockReturnValue(fakeJobJson),
      };

      mockBullMQAdapterInstance.getJobs.mockResolvedValue([fakeJob]);
      mockBullMQAdapterInstance.getJobCounts.mockResolvedValue(fakeCounts);

      const result = await adapter.paginateJobs('sap-sync', 'failed', 1, 20);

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
    it('includes the retention policy for sap-sync in the queue summary', async () => {
      mockBullMQAdapterInstance.getJobCounts.mockResolvedValue(fakeCounts);
      mockBullMQAdapterInstance.isPaused.mockResolvedValue(false);
      mockBullMQAdapterInstance.getName.mockReturnValue('sap-sync');

      const queues: QueueManagerQueueSummary[] = await adapter.getQueues();

      expect(queues[0].retention).toEqual({
        completed: { count: 1000, age: 604800 },
        failed: { count: 5000, age: 2592000 },
      });
    });
  });
});
