import { queueManagerComputeTimeToDrain } from './queue-manager-compute-time-to-drain.function.js';

const BUCKET_MS = 300_000;
const T0 = Date.parse('2026-10-30T00:05:00Z');

interface RowOptions {
  completedJobs?: number;
  failedJobs?: number;
  busyMs?: number;
  pending?: number;
  slots?: number;
}

const row = (index: number, options: RowOptions = {}) => ({
  bucketEnd: new Date(T0 + index * BUCKET_MS).toISOString(),
  completedJobs: options.completedJobs ?? 0,
  failedJobs: options.failedJobs ?? 0,
  completedBusyMs: options.busyMs ?? 0,
  failedBusyMs: 0,
  waitingJobs: options.pending ?? 0,
  prioritizedJobs: 0,
  slots: options.slots ?? 1,
});

describe('queueManagerComputeTimeToDrain', () => {
  it('is pending x mean duration / slots: 100 pending, 3 s mean, 1 slot is 300 s', () => {
    const rows = [row(0, { completedJobs: 10, busyMs: 30_000 }), row(1, { pending: 100 })];

    expect(queueManagerComputeTimeToDrain(rows)).toBe(300_000);
  });

  it('divides by the slots of the latest row', () => {
    const rows = [
      row(0, { completedJobs: 10, busyMs: 30_000 }),
      row(1, { pending: 100, slots: 4 }),
    ];

    expect(queueManagerComputeTimeToDrain(rows)).toBe(75_000);
  });

  it('counts failed jobs and their busy time in the mean duration', () => {
    const rows = [
      { ...row(0), completedJobs: 1, completedBusyMs: 2_000, failedJobs: 1, failedBusyMs: 4_000 },
      row(1, { pending: 10 }),
    ];

    expect(queueManagerComputeTimeToDrain(rows)).toBe(30_000);
  });

  it('is null, not zero, when no job finished and pending remains', () => {
    expect(queueManagerComputeTimeToDrain([row(0, { pending: 5 })])).toBeNull();
  });

  it('is 0 when nothing is pending', () => {
    expect(queueManagerComputeTimeToDrain([row(0, { completedJobs: 4, busyMs: 8_000 })])).toBe(0);
  });

  it('is null when the latest row has no slots', () => {
    const rows = [
      row(0, { completedJobs: 10, busyMs: 30_000 }),
      row(1, { pending: 100, slots: 0 }),
    ];

    expect(queueManagerComputeTimeToDrain(rows)).toBeNull();
  });

  it('is null for a queue without rows', () => {
    expect(queueManagerComputeTimeToDrain([])).toBeNull();
  });
});
