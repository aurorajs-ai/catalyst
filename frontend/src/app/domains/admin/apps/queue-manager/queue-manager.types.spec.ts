/**
 * Tests for pure helper functions in queue-manager.types.ts
 *
 * Covers:
 *   1. getCountForStatus — maps each JobStatus to the correct counts field
 *   2. canRetryStatus — true only for failed/completed
 *   3. canPromoteStatus — true only for delayed/waiting/prioritized
 *
 * Every assertion is non-tautological: each would FAIL if the corresponding
 * branch were inverted or the constant lists were swapped.
 */
import {
  canPromoteStatus,
  canRetryStatus,
  getCountForStatus,
  JOB_STATUSES,
  type QueueManagerJobCounts,
} from './queue-manager.types';

// ── Fixture ───────────────────────────────────────────────────────────────────

const COUNTS: QueueManagerJobCounts = {
  latest: 10,
  active: 3,
  waiting: 7,
  waitingChildren: 2,
  prioritized: 1,
  completed: 50,
  failed: 4,
  delayed: 6,
  paused: 0,
};

// ── getCountForStatus ─────────────────────────────────────────────────────────

describe('getCountForStatus', () => {
  it('returns counts.latest for status "latest"', () => {
    expect(getCountForStatus(COUNTS, 'latest')).toBe(10);
  });

  it('returns counts.active for status "active"', () => {
    expect(getCountForStatus(COUNTS, 'active')).toBe(3);
  });

  it('returns counts.waiting for status "waiting"', () => {
    expect(getCountForStatus(COUNTS, 'waiting')).toBe(7);
  });

  it('returns counts.waitingChildren for status "waiting-children"', () => {
    // The status string uses a dash but the field uses camelCase — non-tautological.
    expect(getCountForStatus(COUNTS, 'waiting-children')).toBe(2);
  });

  it('returns counts.prioritized for status "prioritized"', () => {
    expect(getCountForStatus(COUNTS, 'prioritized')).toBe(1);
  });

  it('returns counts.completed for status "completed"', () => {
    expect(getCountForStatus(COUNTS, 'completed')).toBe(50);
  });

  it('returns counts.failed for status "failed"', () => {
    expect(getCountForStatus(COUNTS, 'failed')).toBe(4);
  });

  it('returns counts.delayed for status "delayed"', () => {
    expect(getCountForStatus(COUNTS, 'delayed')).toBe(6);
  });

  it('returns counts.paused for status "paused"', () => {
    expect(getCountForStatus(COUNTS, 'paused')).toBe(0);
  });

  it('covers all declared JOB_STATUSES (no missing branch)', () => {
    // If a new status is added to JOB_STATUSES without updating getCountForStatus,
    // this test fails because getCountForStatus would return undefined.
    for (const status of JOB_STATUSES) {
      const result = getCountForStatus(COUNTS, status);
      expect(typeof result).toBe('number');
    }
  });
});

// ── canRetryStatus ────────────────────────────────────────────────────────────

describe('canRetryStatus', () => {
  it('returns true for "failed"', () => {
    // Non-tautological: if RETRYABLE_STATUSES were empty, this would FAIL.
    expect(canRetryStatus('failed')).toBe(true);
  });

  it('returns true for "completed"', () => {
    expect(canRetryStatus('completed')).toBe(true);
  });

  it('returns false for "active"', () => {
    // Non-tautological: if every status returned true, this would FAIL.
    expect(canRetryStatus('active')).toBe(false);
  });

  it('returns false for "waiting"', () => {
    expect(canRetryStatus('waiting')).toBe(false);
  });

  it('returns false for "delayed"', () => {
    expect(canRetryStatus('delayed')).toBe(false);
  });

  it('returns false for "paused"', () => {
    expect(canRetryStatus('paused')).toBe(false);
  });

  it('returns false for an unknown status string', () => {
    expect(canRetryStatus('unknown-status')).toBe(false);
  });
});

// ── canPromoteStatus ──────────────────────────────────────────────────────────

describe('canPromoteStatus', () => {
  it('returns true for "delayed"', () => {
    expect(canPromoteStatus('delayed')).toBe(true);
  });

  it('returns true for "waiting"', () => {
    expect(canPromoteStatus('waiting')).toBe(true);
  });

  it('returns true for "prioritized"', () => {
    expect(canPromoteStatus('prioritized')).toBe(true);
  });

  it('returns false for "failed"', () => {
    // Non-tautological: failed is retryable but NOT promotable — if PROMOTABLE_STATUSES
    // accidentally included 'failed', this would FAIL.
    expect(canPromoteStatus('failed')).toBe(false);
  });

  it('returns false for "active"', () => {
    expect(canPromoteStatus('active')).toBe(false);
  });

  it('returns false for "completed"', () => {
    expect(canPromoteStatus('completed')).toBe(false);
  });

  it('returns false for "latest"', () => {
    expect(canPromoteStatus('latest')).toBe(false);
  });

  it('returns false for an unknown status string', () => {
    expect(canPromoteStatus('anything-else')).toBe(false);
  });
});
