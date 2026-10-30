import { queueManagerComputePendingTrend } from './queue-manager-compute-pending-trend.function.js';

const T0 = Date.parse('2026-10-30T10:00:00Z');

const row = (minutes: number, waitingJobs: number, prioritizedJobs = 0) => ({
  bucketEnd: new Date(T0 + minutes * 60_000).toISOString(),
  waitingJobs,
  prioritizedJobs,
});

describe('queueManagerComputePendingTrend', () => {
  it('defines pending as waiting plus prioritized', () => {
    const trend = queueManagerComputePendingTrend([row(0, 10, 5)]);

    expect(trend?.pending).toBe(15);
  });

  it('grows when the latest pending exceeds the row 60 minutes earlier', () => {
    const trend = queueManagerComputePendingTrend([row(60, 80), row(0, 50)]);

    expect(trend).toEqual({ pending: 80, isPendingGrowing: true });
  });

  it('does not grow when the latest pending is below the reference', () => {
    const trend = queueManagerComputePendingTrend([row(60, 40), row(0, 50)]);

    expect(trend).toEqual({ pending: 40, isPendingGrowing: false });
  });

  it('does not grow when pending is equal to the reference', () => {
    expect(queueManagerComputePendingTrend([row(60, 50), row(0, 50)])?.isPendingGrowing).toBe(
      false,
    );
  });

  it('compares against the row exactly 60 minutes earlier, not the previous or the oldest', () => {
    const rows = [row(60, 80), row(55, 100), row(5, 10), row(0, 70)];

    expect(queueManagerComputePendingTrend(rows)?.isPendingGrowing).toBe(true);
  });

  it('does not grow without a reference row (first hour or a gap)', () => {
    expect(queueManagerComputePendingTrend([row(60, 80), row(50, 1)])?.isPendingGrowing).toBe(
      false,
    );
  });

  it('is null for a queue without rows', () => {
    expect(queueManagerComputePendingTrend([])).toBeNull();
  });
});
