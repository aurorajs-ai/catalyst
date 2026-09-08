/**
 * TDD spec for the pure helpers in `scripts/backlog/watch.ts` (task 3.20).
 *
 * Runner: `node --import tsx --test scripts/backlog/watch.test.ts`
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Observability of running and busy dispatch
 * state": `latestAttemptDirName` selects the `intento-N` directory `pnpm backlog:watch <id>` should
 * tail; `buildSlotsTable`/`formatSlotsTable` render the busy-slots listing `pnpm backlog:watch`
 * (no id) prints; `readNewBytes` is the pure step behind the `tail -f`-like follow (real polling
 * and `fs.watch` wiring is verified manually, per tasks.md 3.20, not unit-tested here).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LANE, type DispatchLock, type SlotInfo } from './types.js';
import {
  buildSlotsTable,
  followTick,
  formatSlotsTable,
  latestAttemptDirName,
  readNewBytes,
} from './watch.js';

// ── latestAttemptDirName ────────────────────────────────────────────────────────

describe('latestAttemptDirName', () => {
  it('returns null when no intento-N directory is present', () => {
    assert.equal(latestAttemptDirName(['stream.jsonl', 'meta.json']), null);
  });

  it('picks the highest-numbered intento-N directory among several', () => {
    assert.equal(latestAttemptDirName(['intento-1', 'intento-3', 'intento-2']), 'intento-3');
  });

  it('ignores non-matching entries mixed in with real attempt directories', () => {
    assert.equal(
      latestAttemptDirName(['intento-1', 'locks', 'slots.json', 'intento-10']),
      'intento-10',
    );
  });

  it('handles a single attempt directory', () => {
    assert.equal(latestAttemptDirName(['intento-1']), 'intento-1');
  });
});

// ── buildSlotsTable / formatSlotsTable ──────────────────────────────────────────

function slot(overrides: Partial<SlotInfo> = {}): SlotInfo {
  return {
    name: 'dispatch-a',
    path: '/slots/dispatch-a',
    lane: null,
    taskId: null,
    pid: null,
    lockfileHash: null,
    ...overrides,
  };
}

function lock(overrides: Partial<DispatchLock> & { taskId: string }): DispatchLock {
  return {
    slot: 'dispatch-a',
    pid: 111,
    startedAt: '2026-09-06T12:00:00.000Z',
    heartbeatAt: '2026-09-06T12:01:00.000Z',
    lane: LANE.LOCAL,
    attempt: 1,
    branch: `task/${overrides.taskId}`,
    ...overrides,
  };
}

describe('buildSlotsTable', () => {
  it('lists only occupied slots, matching each to its lock for the started timestamp', () => {
    const rows = buildSlotsTable(
      [
        slot({ name: 'dispatch-a', lane: LANE.LOCAL, taskId: 'AU-1', pid: 111 }),
        slot({ name: 'dispatch-b' }),
      ],
      [lock({ taskId: 'AU-1', startedAt: '2026-09-06T12:00:00.000Z' })],
    );
    assert.deepEqual(rows, [
      {
        slot: 'dispatch-a',
        task: 'AU-1',
        lane: 'local',
        pid: '111',
        started: '2026-09-06T12:00:00.000Z',
      },
    ]);
  });

  it('is empty when every slot is free', () => {
    assert.deepEqual(buildSlotsTable([slot(), slot({ name: 'dispatch-b' })], []), []);
  });

  it('tolerates a busy slot with no matching lock (started blank rather than throwing)', () => {
    const rows = buildSlotsTable([slot({ lane: LANE.FRONTIER, taskId: 'AU-9', pid: 222 })], []);
    assert.deepEqual(rows, [
      { slot: 'dispatch-a', task: 'AU-9', lane: 'frontier', pid: '222', started: '' },
    ]);
  });
});

describe('formatSlotsTable', () => {
  it('renders a friendly message when nothing is busy', () => {
    assert.equal(formatSlotsTable([]), 'No busy slots.');
  });

  it('renders an aligned header + row table for busy slots', () => {
    const output = formatSlotsTable([
      {
        slot: 'dispatch-a',
        task: 'AU-1',
        lane: 'local',
        pid: '111',
        started: '2026-09-06T12:00:00.000Z',
      },
    ]);
    const lines = output.split('\n');
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^slot\s+task\s+lane\s+pid\s+started$/);
    assert.match(lines[1], /^dispatch-a\s+AU-1\s+local\s+111\s+2026-09-06T12:00:00\.000Z$/);
  });

  it('aligns columns across multiple rows of differing width', () => {
    const output = formatSlotsTable([
      { slot: 'dispatch-a', task: 'AU-1', lane: 'local', pid: '111', started: 't1' },
      { slot: 'dispatch-b', task: 'AU-100', lane: 'frontier', pid: '2', started: 't2' },
    ]);
    const lines = output.split('\n');
    // The "task" column must be padded to fit "AU-100" (6 chars) even on the AU-1 row.
    assert.ok(lines[1].startsWith('dispatch-a  AU-1   '));
  });
});

// ── readNewBytes ─────────────────────────────────────────────────────────────────

describe('readNewBytes', () => {
  it('returns empty content and the same size when nothing grew', () => {
    const result = readNewBytes({
      previousSize: 100,
      currentSize: 100,
      readRange: () => 'should not be called',
    });
    assert.deepEqual(result, { content: '', newSize: 100 });
  });

  it('reads only the new range when the file grew, and returns the new size', () => {
    const calls: number[] = [];
    const result = readNewBytes({
      previousSize: 50,
      currentSize: 80,
      readRange: (start) => {
        calls.push(start);
        return 'new bytes';
      },
    });
    assert.deepEqual(result, { content: 'new bytes', newSize: 80 });
    assert.deepEqual(calls, [50]);
  });

  it('treats a shrunk file (truncated/rotated) as nothing new, never a negative range', () => {
    const result = readNewBytes({
      previousSize: 200,
      currentSize: 10,
      readRange: () => 'unexpected',
    });
    assert.deepEqual(result, { content: '', newSize: 200 });
  });
});

// ── followTick (AU-8 point 1: stop-on-lock-disappearance, with a final flush) ───

describe('followTick', () => {
  it('keeps following (done: false) while the lock is still there, even with nothing new to read', () => {
    const result = followTick({
      previousSize: 100,
      currentSize: 100,
      lockExists: true,
      readRange: () => 'should not be called',
    });
    assert.deepEqual(result, { content: '', newSize: 100, done: false });
  });

  it('reads new bytes normally while the lock is alive', () => {
    const result = followTick({
      previousSize: 10,
      currentSize: 20,
      lockExists: true,
      readRange: (start) => {
        assert.equal(start, 10);
        return 'tail growth';
      },
    });
    assert.deepEqual(result, { content: 'tail growth', newSize: 20, done: false });
  });

  // The load-bearing case: the lock disappeared, but the file grew since the last tick (the close
  // renders `run.log` BEFORE it removes the lock — see `attempt.ts`'s `finish`/`stopHeartbeat`
  // ordering — so the final growth and the lock's disappearance are typically observed on the very
  // same tick). The tick must still return that growth: `done: true` tells the caller to stop
  // AFTER this flush, never instead of it.
  it('flushes the final growth on the SAME tick the lock disappears, and reports done', () => {
    const result = followTick({
      previousSize: 50,
      currentSize: 90,
      lockExists: false,
      readRange: (start) => {
        assert.equal(start, 50);
        return 'the last lines of run.log';
      },
    });
    assert.deepEqual(result, { content: 'the last lines of run.log', newSize: 90, done: true });
  });

  it('reports done with no content when the lock is gone and nothing grew since the last tick', () => {
    const result = followTick({
      previousSize: 90,
      currentSize: 90,
      lockExists: false,
      readRange: () => 'should not be called',
    });
    assert.deepEqual(result, { content: '', newSize: 90, done: true });
  });

  it('a live lock never sets done, no matter how the file moved', () => {
    const result = followTick({
      previousSize: 90,
      currentSize: 90,
      lockExists: true,
      readRange: () => 'should not be called',
    });
    assert.equal(result.done, false);
  });
});
