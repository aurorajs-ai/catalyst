/**
 * Task 4.2 / 4.6 — Resolver permission-gating unit tests.
 *
 * TDD: tests the business logic guards (obliterate-paused, retry-state).
 * Direct instantiation pattern from catalyst-backend-testing SKILL (avoids
 * @Auth/ESM ts-jest limitation).
 *
 * @Auth pulls in jwks-rsa (ESM) which ts-jest cannot transform.
 * We mock the decorator at module level so the resolver file can load in Jest.
 * Permission enforcement is tested at integration level via the seed pattern.
 */

// Mock @Auth before any import that loads the decorator chain.
// This replaces the real @Auth (which uses jwks-rsa ESM) with a no-op.
vi.mock('@aurora/decorators/auth.decorator.js', () => ({
  Auth:
    (..._permissions: string[]) =>
    () =>
      undefined,
}));

import type { Mock, Mocked } from 'vitest';
import type { IQueueInspectorPort, QueueManagerJobJson } from '@app/queue-manager/domain/ports/index.js';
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

describe('QueueManagerReadResolver', () => {
  let resolver: QueueManagerReadResolver;

  beforeEach(() => {
    vi.clearAllMocks();
    resolver = new QueueManagerReadResolver(mockPort);
  });

  it('getQueues delegates to port.getQueues()', async () => {
    mockPort.getQueues.mockResolvedValue([]);
    const result = await resolver.getQueues();
    expect(mockPort.getQueues).toHaveBeenCalledTimes(1);
    expect(result).toEqual([]);
  });

  it('findQueue delegates to port.findQueue(name)', async () => {
    mockPort.findQueue.mockResolvedValue(null);
    await resolver.findQueue('sap-sync');
    expect(mockPort.findQueue).toHaveBeenCalledWith('sap-sync');
  });

  it('paginateJobs delegates with all args', async () => {
    mockPort.paginateJobs.mockResolvedValue({ jobs: [], totalCount: 0, page: 1, pageSize: 20 });
    await resolver.paginateJobs('sap-sync', 'failed', 1, 20);
    expect(mockPort.paginateJobs).toHaveBeenCalledWith('sap-sync', 'failed', 1, 20);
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

    await resolver.retryJob('sap-sync', 'j1');
    expect(mockPort.retryJob).toHaveBeenCalledWith('sap-sync', 'j1');
  });

  it('retryJob succeeds for a completed job', async () => {
    mockPort.findJob.mockResolvedValue({ json: makeJobJson(), state: 'completed', logs: [] });
    mockPort.retryJob.mockResolvedValue(undefined);

    await resolver.retryJob('sap-sync', 'j1');
    expect(mockPort.retryJob).toHaveBeenCalledWith('sap-sync', 'j1');
  });

  it('retryJob throws for an active (non-retryable) job', async () => {
    mockPort.findJob.mockResolvedValue({ json: makeJobJson(), state: 'active', logs: [] });

    await expect(resolver.retryJob('sap-sync', 'j1')).rejects.toThrow();
    expect(mockPort.retryJob).not.toHaveBeenCalled();
  });

  it('retryJob throws when job is not found', async () => {
    mockPort.findJob.mockResolvedValue(null);
    await expect(resolver.retryJob('sap-sync', 'missing')).rejects.toThrow();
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
      name: 'sap-sync',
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

    await resolver.obliterateQueue('sap-sync');
    expect(mockPort.obliterateQueue).toHaveBeenCalledWith('sap-sync');
  });

  it('obliterateQueue throws when queue is not paused', async () => {
    mockPort.findQueue.mockResolvedValue({
      name: 'sap-sync',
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

    await expect(resolver.obliterateQueue('sap-sync')).rejects.toThrow(/paused/i);
    expect(mockPort.obliterateQueue).not.toHaveBeenCalled();
  });

  it('obliterateQueue throws when queue is not found', async () => {
    mockPort.findQueue.mockResolvedValue(null);
    await expect(resolver.obliterateQueue('sap-sync')).rejects.toThrow();
  });

  it('emptyQueue delegates to port.emptyQueue', async () => {
    mockPort.emptyQueue.mockResolvedValue(undefined);
    await resolver.emptyQueue('sap-sync');
    expect(mockPort.emptyQueue).toHaveBeenCalledWith('sap-sync');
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
    await resolver.addJob('sap-sync', 'test', { key: 'value' }, { attempts: 3 });
    expect(mockPort.addJob).toHaveBeenCalledWith(
      'sap-sync',
      'test',
      { key: 'value' },
      { attempts: 3 },
    );
  });

  it('updateJobData delegates to port.updateJobData', async () => {
    mockPort.updateJobData.mockResolvedValue(undefined);
    await resolver.updateJobData('sap-sync', 'j1', { newData: true });
    expect(mockPort.updateJobData).toHaveBeenCalledWith('sap-sync', 'j1', { newData: true });
  });
});
