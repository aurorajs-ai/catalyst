import { queueManagerComputeOccupancy } from './queue-manager-compute-occupancy.function.js';

const BUCKET_MS = 300_000;
const T0 = Date.parse('2026-10-30T00:05:00Z');

const row = (index: number, busyMs: number, capacityMs = BUCKET_MS) => ({
  bucketEnd: new Date(T0 + index * BUCKET_MS).toISOString(),
  completedBusyMs: busyMs,
  failedBusyMs: 0,
  capacityMs,
});

describe('queueManagerComputeOccupancy', () => {
  it('is busy time over capacity: 2520 s over 12 buckets of 1 slot is 0.7', () => {
    const rows = Array.from({ length: 12 }, (_, index) => row(index, 210_000));

    expect(queueManagerComputeOccupancy(rows)).toBeCloseTo(0.7, 10);
  });

  it('adds completed and failed busy time', () => {
    const rows = [{ ...row(0, 60_000), failedBusyMs: 90_000 }];

    expect(queueManagerComputeOccupancy(rows)).toBe(0.5);
  });

  it('is 0 for an idle queue that has capacity', () => {
    expect(queueManagerComputeOccupancy([row(0, 0), row(1, 0)])).toBe(0);
  });

  it('uses only the latest 12 rows, whatever the input order', () => {
    const old = row(-1, 300_000);
    const latest = Array.from({ length: 12 }, (_, index) => row(index, 0));

    expect(queueManagerComputeOccupancy([...latest, old])).toBe(0);
    expect(queueManagerComputeOccupancy([old, ...latest])).toBe(0);
  });

  it('uses fewer rows when fewer exist, with their own capacity', () => {
    const rows = Array.from({ length: 4 }, (_, index) => row(index, 150_000));

    expect(queueManagerComputeOccupancy(rows)).toBe(0.5);
  });

  it('is null when there is no capacity (no workers), never a division by zero', () => {
    expect(queueManagerComputeOccupancy([row(0, 0, 0), row(1, 0, 0)])).toBeNull();
  });

  it('is null when the queue has no rows', () => {
    expect(queueManagerComputeOccupancy([])).toBeNull();
  });
});
