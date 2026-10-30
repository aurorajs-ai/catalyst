import type { QueueLoadFinishedJob } from '@app/queue-manager/domain/ports/index.js';
import { queueManagerSummarizeFinishedJobs } from './queue-manager-summarize-finished-jobs.function.js';

const job = (overrides: Partial<QueueLoadFinishedJob> = {}): QueueLoadFinishedJob => ({
  timestamp: 0,
  delay: 0,
  processedOn: 0,
  finishedOn: 0,
  attemptsMade: 1,
  stalledCount: 0,
  ...overrides,
});

describe('queueManagerSummarizeFinishedJobs', () => {
  it('sums completed and failed busy time separately (2 x 30 s completed, 1 x 20 s failed)', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [
        job({ processedOn: 1_000, finishedOn: 31_000 }),
        job({ processedOn: 40_000, finishedOn: 70_000 }),
      ],
      failed: [job({ processedOn: 100_000, finishedOn: 120_000 })],
    });

    expect(summary.completedJobs).toBe(2);
    expect(summary.completedBusyMs).toBe(60_000);
    expect(summary.failedJobs).toBe(1);
    expect(summary.failedBusyMs).toBe(20_000);
    expect(summary.maxJobDurationMs).toBe(30_000);
  });

  it('reports no maximum duration and zero sums for an empty window', () => {
    const summary = queueManagerSummarizeFinishedJobs({ completed: [], failed: [] });

    expect(summary).toEqual({
      completedJobs: 0,
      failedJobs: 0,
      completedBusyMs: 0,
      failedBusyMs: 0,
      maxJobDurationMs: null,
      queueWaitMs: 0,
      maxQueueWaitMs: null,
      retriedJobs: 0,
      retryAttempts: 0,
      stalledJobs: 0,
    });
  });

  it('measures the queue wait of a first attempt without the intended delay', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [
        job({ timestamp: 1_000, delay: 60_000, processedOn: 76_000, finishedOn: 80_000 }),
      ],
      failed: [],
    });

    expect(summary.queueWaitMs).toBe(15_000);
    expect(summary.maxQueueWaitMs).toBe(15_000);
  });

  it('excludes retried jobs from the wait and counts their extra attempts', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [
        job({ timestamp: 0, delay: 0, processedOn: 5_000, finishedOn: 6_000 }),
        job({ timestamp: 0, delay: 0, processedOn: 900_000, finishedOn: 901_000, attemptsMade: 3 }),
      ],
      failed: [],
    });

    expect(summary.queueWaitMs).toBe(5_000);
    expect(summary.maxQueueWaitMs).toBe(5_000);
    expect(summary.retriedJobs).toBe(1);
    expect(summary.retryAttempts).toBe(2);
  });

  it('keeps the maximum wait and the sum over several first-attempt jobs', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [
        job({ timestamp: 0, processedOn: 2_000, finishedOn: 3_000 }),
        job({ timestamp: 0, processedOn: 9_000, finishedOn: 10_000 }),
      ],
      failed: [job({ timestamp: 0, processedOn: 4_000, finishedOn: 5_000 })],
    });

    expect(summary.queueWaitMs).toBe(15_000);
    expect(summary.maxQueueWaitMs).toBe(9_000);
  });

  it('counts a promoted delayed job as zero wait, never negative', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [job({ timestamp: 0, delay: 60_000, processedOn: 10_000, finishedOn: 11_000 })],
      failed: [],
    });

    expect(summary.queueWaitMs).toBe(0);
  });

  it('counts stalled jobs of both sets', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [job({ stalledCount: 1 }), job()],
      failed: [job({ stalledCount: 2 })],
    });

    expect(summary.stalledJobs).toBe(2);
  });

  it('counts a job that never started as finished but adds no busy time or wait', () => {
    const summary = queueManagerSummarizeFinishedJobs({
      completed: [],
      failed: [job({ processedOn: null, finishedOn: 50_000 })],
    });

    expect(summary.failedJobs).toBe(1);
    expect(summary.failedBusyMs).toBe(0);
    expect(summary.maxJobDurationMs).toBeNull();
    expect(summary.maxQueueWaitMs).toBeNull();
  });
});
