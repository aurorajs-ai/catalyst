import { queueManagerHasPossibleRetentionLoss } from './queue-manager-has-possible-retention-loss.function.js';

const BUCKET_END = Date.parse('2026-10-30T10:05:00Z');
const BUCKET_START = BUCKET_END - 5 * 60_000;

const input = (
  overrides: Partial<Parameters<typeof queueManagerHasPossibleRetentionLoss>[0]> = {},
) => ({
  completedJobs: 10,
  failedJobs: 1,
  missingJobHashes: 0,
  bucketStart: new Date(BUCKET_START),
  bucketEnd: new Date(BUCKET_END),
  retention: {
    completed: { count: 1000, age: 604_800 },
    failed: { count: 5000, age: 2_592_000 },
  },
  ...overrides,
});

describe('queueManagerHasPossibleRetentionLoss', () => {
  it('is false for a small recent window', () => {
    expect(queueManagerHasPossibleRetentionLoss(input())).toBe(false);
  });

  it('is true when completed jobs reach the completed retention count', () => {
    expect(queueManagerHasPossibleRetentionLoss(input({ completedJobs: 1000 }))).toBe(true);
  });

  it('is false one completed job below the retention count', () => {
    expect(queueManagerHasPossibleRetentionLoss(input({ completedJobs: 999 }))).toBe(false);
  });

  it('is true when failed jobs reach the failed retention count', () => {
    expect(queueManagerHasPossibleRetentionLoss(input({ failedJobs: 5000 }))).toBe(true);
  });

  it('is true when the window starts before the smaller retention age', () => {
    const start = BUCKET_END - 604_800 * 1000 - 1;

    expect(queueManagerHasPossibleRetentionLoss(input({ bucketStart: new Date(start) }))).toBe(
      true,
    );
  });

  it('is false when the window starts exactly at the smaller retention age', () => {
    const start = BUCKET_END - 604_800 * 1000;

    expect(queueManagerHasPossibleRetentionLoss(input({ bucketStart: new Date(start) }))).toBe(
      false,
    );
  });

  it('is true when a job hash was missing', () => {
    expect(queueManagerHasPossibleRetentionLoss(input({ missingJobHashes: 1 }))).toBe(true);
  });

  it('ignores a policy that declares no count or age', () => {
    expect(
      queueManagerHasPossibleRetentionLoss(
        input({ completedJobs: 100_000, failedJobs: 100_000, retention: {} }),
      ),
    ).toBe(false);
  });
});
