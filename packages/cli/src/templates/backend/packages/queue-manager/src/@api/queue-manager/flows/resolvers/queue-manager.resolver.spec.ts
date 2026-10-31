/**
 * Task 4.2 / 4.6 — Resolver permission-gating unit tests.
 *
 * TDD: tests the business logic guards (obliterate-paused, retry-state).
 * Direct instantiation pattern from catalyst-backend-testing SKILL: the resolvers
 * are constructed directly, never through a TestingModule, so `@Auth`'s guards
 * (only invoked by a real HTTP/GraphQL pipeline) never need to be provided here.
 * Permission enforcement is tested at integration level via the seed pattern.
 */

import type {
  IQueueInspectorPort,
  QueueManagerJobJson,
} from '@app/queue-manager/domain/ports/index.js';
import type { Mocked } from 'vitest';
import {
  QueueManagerAuthorResolver,
  QueueManagerDestroyResolver,
  QueueManagerOperateResolver,
  QueueManagerReadResolver,
} from './queue-manager.resolver.js';

const makeJobJson = (overrides: Partial<QueueManagerJobJson> = {}): QueueManagerJobJson => ({
  id: 'j1',
  name: 'test-job',
  timestamp: 0,
  processedOn: null,
  finishedOn: null,
  attemptsMade: 1,
  failedReason: '',
  stacktrace: [],
  data: null,
  returnValue: null,
  opts: null,
  delay: 0,
  progress: 0,
  ...overrides,
});

const mockPort: Mocked<IQueueInspectorPort> = {
  getQueues: vi.fn(),
  findQueue: vi.fn(),
  paginateJobs: vi.fn(),
  findJob: vi.fn(),
  getRedisStats: vi.fn(),
  getMetrics: vi.fn(),
  retryJob: vi.fn(),
  retryAllJobs: vi.fn(),
  promoteJob: vi.fn(),
  promoteAllJobs: vi.fn(),
  pauseQueue: vi.fn(),
  resumeQueue: vi.fn(),
  addJob: vi.fn(),
  duplicateJob: vi.fn(),
  updateJobData: vi.fn(),
  cleanQueue: vi.fn(),
  emptyQueue: vi.fn(),
  obliterateQueue: vi.fn(),
};

const mockQueueLoad = { main: vi.fn() };
const mockQueueLoadHistory = { main: vi.fn() };

describe('QueueManagerReadResolver', () => {
  let resolver: QueueManagerReadResolver;

  beforeEach(() => {
    vi.clearAllMocks();
    resolver = new QueueManagerReadResolver(
      mockPort,
      mockQueueLoad as never,
      mockQueueLoadHistory as never,
    );
  });

  it('getQueueLoad returns the load overview of the read service', async () => {
    const overview = { queues: [], worst: null };
    mockQueueLoad.main.mockResolvedValue(overview);

    await expect(resolver.getQueueLoad()).resolves.toBe(overview);
    expect(mockQueueLoad.main).toHaveBeenCalledTimes(1);
  });

  it('getQueueLoadHistory passes the range and the request timezone to the history service', async () => {
    const series = [{ queueName: 'alpha', points: [] }];
    mockQueueLoadHistory.main.mockResolvedValue(series);

    await expect(resolver.getQueueLoadHistory('DAYS_15' as never, 'Europe/Madrid')).resolves.toBe(
      series,
    );
    expect(mockQueueLoadHistory.main).toHaveBeenCalledWith('DAYS_15', 'Europe/Madrid');
  });

  it('getQueues delegates to port.getQueues()', async () => {
    mockPort.getQueues.mockResolvedValue([]);
    const result = await resolver.getQueues();
    expect(mockPort.getQueues).toHaveBeenCalledTimes(1);
    expect(result).toEqual([]);
  });

  it('findQueue delegates to port.findQueue(name)', async () => {
    mockPort.findQueue.mockResolvedValue(null);
    await resolver.findQueue('orders-sync');
    expect(mockPort.findQueue).toHaveBeenCalledWith('orders-sync');
  });

  it('paginateJobs delegates with all args', async () => {
    mockPort.paginateJobs.mockResolvedValue({ jobs: [], totalCount: 0, page: 1, pageSize: 20 });
    await resolver.paginateJobs('orders-sync', 'failed', 1, 20);
    expect(mockPort.paginateJobs).toHaveBeenCalledWith('orders-sync', 'failed', 1, 20);
  });
});

describe('QueueManagerOperateResolver — retry state guard', () => {
  let resolver: QueueManagerOperateResolver;

  beforeEach(() => {
    vi.clearAllMocks();
    resolver = new QueueManagerOperateResolver(mockPort);
  });

  it('retryJob succeeds for a failed job', async () => {
    mockPort.findJob.mockResolvedValue({ json: makeJobJson(), state: 'failed', logs: [] });
    mockPort.retryJob.mockResolvedValue(undefined);

    await resolver.retryJob('orders-sync', 'j1');
    expect(mockPort.retryJob).toHaveBeenCalledWith('orders-sync', 'j1');
  });

  it('retryJob succeeds for a completed job', async () => {
    mockPort.findJob.mockResolvedValue({ json: makeJobJson(), state: 'completed', logs: [] });
    mockPort.retryJob.mockResolvedValue(undefined);

    await resolver.retryJob('orders-sync', 'j1');
    expect(mockPort.retryJob).toHaveBeenCalledWith('orders-sync', 'j1');
  });

  it('retryJob throws for an active (non-retryable) job', async () => {
    mockPort.findJob.mockResolvedValue({ json: makeJobJson(), state: 'active', logs: [] });

    await expect(resolver.retryJob('orders-sync', 'j1')).rejects.toThrow();
    expect(mockPort.retryJob).not.toHaveBeenCalled();
  });

  it('retryJob throws when job is not found', async () => {
    mockPort.findJob.mockResolvedValue(null);
    await expect(resolver.retryJob('orders-sync', 'missing')).rejects.toThrow();
  });
});

describe('QueueManagerDestroyResolver — obliterate guard', () => {
  let resolver: QueueManagerDestroyResolver;

  beforeEach(() => {
    vi.clearAllMocks();
    resolver = new QueueManagerDestroyResolver(mockPort);
  });

  it('obliterateQueue succeeds when queue is paused', async () => {
    mockPort.findQueue.mockResolvedValue({
      name: 'orders-sync',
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
      isPaused: true,
    });
    mockPort.obliterateQueue.mockResolvedValue(undefined);

    await resolver.obliterateQueue('orders-sync');
    expect(mockPort.obliterateQueue).toHaveBeenCalledWith('orders-sync');
  });

  it('obliterateQueue throws when queue is not paused', async () => {
    mockPort.findQueue.mockResolvedValue({
      name: 'orders-sync',
      counts: {
        latest: 0,
        active: 2,
        waiting: 5,
        waitingChildren: 0,
        prioritized: 0,
        completed: 0,
        failed: 0,
        delayed: 0,
        paused: 0,
      },
      isPaused: false,
    });

    await expect(resolver.obliterateQueue('orders-sync')).rejects.toThrow(/paused/i);
    expect(mockPort.obliterateQueue).not.toHaveBeenCalled();
  });

  it('obliterateQueue throws when queue is not found', async () => {
    mockPort.findQueue.mockResolvedValue(null);
    await expect(resolver.obliterateQueue('orders-sync')).rejects.toThrow();
  });

  it('emptyQueue delegates to port.emptyQueue', async () => {
    mockPort.emptyQueue.mockResolvedValue(undefined);
    await resolver.emptyQueue('orders-sync');
    expect(mockPort.emptyQueue).toHaveBeenCalledWith('orders-sync');
  });
});

describe('QueueManagerAuthorResolver', () => {
  let resolver: QueueManagerAuthorResolver;

  beforeEach(() => {
    vi.clearAllMocks();
    resolver = new QueueManagerAuthorResolver(mockPort);
  });

  it('addJob delegates to port.addJob', async () => {
    mockPort.addJob.mockResolvedValue(makeJobJson({ id: 'new-1' }));
    await resolver.addJob('orders-sync', 'test', { key: 'value' }, { attempts: 3 });
    expect(mockPort.addJob).toHaveBeenCalledWith(
      'orders-sync',
      'test',
      { key: 'value' },
      { attempts: 3 },
    );
  });

  it('updateJobData delegates to port.updateJobData', async () => {
    mockPort.updateJobData.mockResolvedValue(undefined);
    await resolver.updateJobData('orders-sync', 'j1', { newData: true });
    expect(mockPort.updateJobData).toHaveBeenCalledWith('orders-sync', 'j1', { newData: true });
  });
});
