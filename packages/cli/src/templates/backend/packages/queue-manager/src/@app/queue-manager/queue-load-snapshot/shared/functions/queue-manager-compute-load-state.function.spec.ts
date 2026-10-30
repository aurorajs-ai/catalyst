import { QUEUE_LOAD_STATE } from '../queue-load.constants.js';
import { queueManagerComputeLoadState } from './queue-manager-compute-load-state.function.js';

const BUCKET_MS = 300_000;
const T0 = Date.parse('2026-10-30T00:05:00Z');

interface RowOptions {
  pending?: number;
  slots?: number;
}

/** 13 rows ending at index 12; the reference row (60 min earlier) is index 0. */
const rows = (busyMs: number, latest: RowOptions, reference: RowOptions = {}) =>
  Array.from({ length: 13 }, (_, index) => {
    const options = index === 12 ? latest : index === 0 ? reference : {};
    const slots = options.slots ?? 1;
    return {
      bucketEnd: new Date(T0 + index * BUCKET_MS).toISOString(),
      completedBusyMs: busyMs,
      failedBusyMs: 0,
      capacityMs: slots * BUCKET_MS,
      waitingJobs: options.pending ?? 0,
      prioritizedJobs: 0,
      slots,
    };
  });

describe('queueManagerComputeLoadState', () => {
  it('is null for a queue without rows', () => {
    expect(queueManagerComputeLoadState([])).toBeNull();
  });

  it('is RELAXED below the threshold, whatever the pending trend', () => {
    // 207 s of 300 s per bucket = 0.69
    const state = queueManagerComputeLoadState(rows(207_000, { pending: 90 }, { pending: 10 }));

    expect(state).toBe(QUEUE_LOAD_STATE.RELAXED);
  });

  it('is BUSY at exactly the threshold when pending does not grow', () => {
    const state = queueManagerComputeLoadState(rows(210_000, { pending: 10 }, { pending: 10 }));

    expect(state).toBe(QUEUE_LOAD_STATE.BUSY);
  });

  it('is SATURATED at the threshold when pending grows', () => {
    const state = queueManagerComputeLoadState(rows(210_000, { pending: 90 }, { pending: 50 }));

    expect(state).toBe(QUEUE_LOAD_STATE.SATURATED);
  });

  it('tells a draining full queue (50 -> 30) from an accumulating one (50 -> 90)', () => {
    expect(queueManagerComputeLoadState(rows(300_000, { pending: 30 }, { pending: 50 }))).toBe(
      QUEUE_LOAD_STATE.BUSY,
    );
    expect(queueManagerComputeLoadState(rows(300_000, { pending: 90 }, { pending: 50 }))).toBe(
      QUEUE_LOAD_STATE.SATURATED,
    );
  });

  it('is NO_WORKERS when the latest row has no slots, even with capacity in older rows', () => {
    const state = queueManagerComputeLoadState(rows(300_000, { slots: 0 }));

    expect(state).toBe(QUEUE_LOAD_STATE.NO_WORKERS);
  });

  it('is NO_WORKERS when the window has no capacity at all', () => {
    const noCapacity = rows(0, { slots: 0 }).map((row) => ({ ...row, capacityMs: 0 }));

    expect(queueManagerComputeLoadState(noCapacity)).toBe(QUEUE_LOAD_STATE.NO_WORKERS);
  });
});
