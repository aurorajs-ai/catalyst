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
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { renderStream } from './render.js';
import { LANE, type DispatchLock, type SlotInfo } from './types.js';
import {
  buildSlotsTable,
  followFile,
  followTick,
  formatSlotsTable,
  latestAttemptDirName,
  readNewBytes,
  splitCompleteLines,
  tailAttemptStream,
  type PollScheduler,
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
        slot({ name: 'dispatch-a', lane: LANE.LOCAL, taskId: 'T-1', pid: 111 }),
        slot({ name: 'dispatch-b' }),
      ],
      [lock({ taskId: 'T-1', startedAt: '2026-09-06T12:00:00.000Z' })],
    );
    assert.deepEqual(rows, [
      {
        slot: 'dispatch-a',
        task: 'T-1',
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
    const rows = buildSlotsTable([slot({ lane: LANE.FRONTIER, taskId: 'T-9', pid: 222 })], []);
    assert.deepEqual(rows, [
      { slot: 'dispatch-a', task: 'T-9', lane: 'frontier', pid: '222', started: '' },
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
        task: 'T-1',
        lane: 'local',
        pid: '111',
        started: '2026-09-06T12:00:00.000Z',
      },
    ]);
    const lines = output.split('\n');
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^slot\s+task\s+lane\s+pid\s+started$/);
    assert.match(lines[1], /^dispatch-a\s+T-1\s+local\s+111\s+2026-09-06T12:00:00\.000Z$/);
  });

  it('aligns columns across multiple rows of differing width', () => {
    const output = formatSlotsTable([
      { slot: 'dispatch-a', task: 'T-1', lane: 'local', pid: '111', started: 't1' },
      { slot: 'dispatch-b', task: 'T-100', lane: 'frontier', pid: '2', started: 't2' },
    ]);
    const lines = output.split('\n');
    // The "task" column must be padded to fit "T-100" (6 chars) even on the T-1 row.
    assert.ok(lines[1].startsWith('dispatch-a  T-1   '));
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

// ── followTick (T-8 point 1: stop-on-lock-disappearance, with a final flush) ───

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

// ── splitCompleteLines (T-30: line-buffering `stream.jsonl`'s live growth) ───────
//
// `stream.jsonl` grows by whole JSON lines, but a poll tick can land mid-write and hand
// `followFile`'s chunk a partial trailing line. `splitCompleteLines` is the pure step that holds
// that partial segment back as `remainder` until the next chunk completes it, so `createLiveRenderer`
// (render.ts) is never fed a line `JSON.parse` cannot handle just because it was read too early.

describe('splitCompleteLines', () => {
  it('splits a chunk with a trailing newline into complete lines, remainder empty', () => {
    const result = splitCompleteLines('', 'a\nb\n');
    assert.deepEqual(result, { lines: ['a', 'b'], remainder: '' });
  });

  it('keeps a partial last line as remainder when the chunk has no trailing newline', () => {
    const result = splitCompleteLines('', 'a\nb\npartial');
    assert.deepEqual(result, { lines: ['a', 'b'], remainder: 'partial' });
  });

  it('prepends the carried-over remainder before splitting the new chunk', () => {
    const result = splitCompleteLines('par', 'tial\nnext\n');
    assert.deepEqual(result, { lines: ['partial', 'next'], remainder: '' });
  });

  it('returns no complete lines when the chunk carries no newline at all', () => {
    const result = splitCompleteLines('so ', 'far no newline');
    assert.deepEqual(result, { lines: [], remainder: 'so far no newline' });
  });
});

// ── followFile (T-8 defects 9 and 10: the poll-scheduling glue itself) ────────

/**
 * A `PollScheduler` a test can drive by hand: `schedule` captures the tick callback instead of
 * arming a real interval, `tick()` invokes it synchronously, and `stopCallCount` proves whether
 * `followFile` ever called the stop function `clearInterval(timer)` reduces to.
 */
function manualScheduler(): {
  schedulePoll: PollScheduler;
  tick: () => void;
  stopCallCount: number;
} {
  let capturedTick: (() => void) | null = null;
  const state = {
    schedulePoll: ((tick) => {
      capturedTick = tick;
      return () => {
        state.stopCallCount += 1;
      };
    }) as PollScheduler,
    tick: () => {
      if (!capturedTick) {
        throw new Error('schedulePoll was never invoked by followFile');
      }
      capturedTick();
    },
    stopCallCount: 0,
  };
  return state;
}

function tempLogPath(name: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-test-'));
  return path.join(dir, name);
}

describe('followFile', () => {
  it(// Defect 9 reproducer: before the fix, a missing file made the tick's `catch { return; }` bail
  // out BEFORE `followTick` — and therefore `lockExists` — was ever consulted, so a watcher whose
  // `run.log` never appears (abortDispatch/dead-worker sweep removed the lock without ever
  // calling `sink.finish()`) polled forever. This test failed on the old code: `exited` stayed
  // `false` and `stopCallCount` stayed `0`.
  'stops once the lock disappears even when the target file never existed (defect 9)', () => {
    const missingPath = tempLogPath('never-created-run.log');
    const scheduler = manualScheduler();
    const chunks: string[] = [];
    let exited = false;
    followFile(missingPath, (chunk) => chunks.push(chunk), {
      lockExists: () => false,
      onExit: () => {
        exited = true;
      },
      schedulePoll: scheduler.schedulePoll,
    });

    scheduler.tick();

    assert.equal(exited, true);
    assert.equal(scheduler.stopCallCount, 1);
    assert.deepEqual(chunks, []);
  });

  it('flushes the final growth to onChunk, then calls onExit exactly once, when the lock disappears', () => {
    const filePath = tempLogPath('run.log');
    fs.writeFileSync(filePath, 'first line\n');
    const scheduler = manualScheduler();
    const chunks: string[] = [];
    let exitCalls = 0;
    followFile(filePath, (chunk) => chunks.push(chunk), {
      lockExists: () => false,
      onExit: () => {
        exitCalls += 1;
      },
      schedulePoll: scheduler.schedulePoll,
    });
    fs.appendFileSync(filePath, 'second line\n');

    scheduler.tick();

    assert.deepEqual(chunks, ['second line\n']);
    assert.equal(exitCalls, 1);
    assert.equal(scheduler.stopCallCount, 1);
  });

  it('never stops when options.lockExists is omitted — the documented default is "never stop"', () => {
    const filePath = tempLogPath('run.log');
    fs.writeFileSync(filePath, 'a');
    const scheduler = manualScheduler();
    const chunks: string[] = [];
    followFile(filePath, (chunk) => chunks.push(chunk), {
      schedulePoll: scheduler.schedulePoll,
      // lockExists intentionally omitted.
    });

    fs.appendFileSync(filePath, 'b');
    scheduler.tick();
    fs.appendFileSync(filePath, 'c');
    scheduler.tick();

    assert.deepEqual(chunks, ['b', 'c']);
    assert.equal(scheduler.stopCallCount, 0);
  });

  it('uses options.initialSize as previousSize instead of its own stat, closing the catch-up race (T-30)', () => {
    // Simulates a caller that already consumed 6 bytes ("first\n") via its own catch-up read, THEN
    // — before followFile ever gets to run, exactly the race window a fresh internal stat cannot
    // see around — a second process appends more. A followFile that stat'd the file itself at
    // construction would read the CURRENT (post-append) size as its baseline and never surface the
    // append at all; only trusting the caller's own count with `initialSize` catches it.
    const filePath = tempLogPath('stream.jsonl');
    fs.writeFileSync(filePath, 'first\n');
    fs.appendFileSync(filePath, 'second\n');
    const scheduler = manualScheduler();
    const chunks: string[] = [];
    followFile(filePath, (chunk) => chunks.push(chunk), {
      initialSize: 6,
      schedulePoll: scheduler.schedulePoll,
    });

    scheduler.tick();

    assert.deepEqual(chunks, ['second\n']);
  });

  it('keeps polling (never calls the stop function) while the lock is still there', () => {
    const filePath = tempLogPath('run.log');
    fs.writeFileSync(filePath, 'a');
    const scheduler = manualScheduler();
    followFile(filePath, () => {}, {
      lockExists: () => true,
      schedulePoll: scheduler.schedulePoll,
    });

    scheduler.tick();
    scheduler.tick();

    assert.equal(scheduler.stopCallCount, 0);
  });
});

// ── `tailAttemptStream` — `main()`'s live-tail wiring, exercised end to end (T-30 AC4) ──────────
//
// tasks.md 3.20's old manual check copied a whole RECORDED fixture into `run.log` and watched it
// stream — that proves a static file can be tailed, never that growth is visible WHILE it happens.
// These tests drive `tailAttemptStream` directly — the SAME function `main()` calls, not a
// hand-copied loop — so editing `main()`'s wiring cannot leave a copy behind for the test to keep
// protecting instead.

describe("main()'s live-tail wiring over a growing stream.jsonl", () => {
  it('renders each event as its own line completes, matching a batch renderStream of the final content', () => {
    const filePath = tempLogPath('stream.jsonl');
    const scheduler = manualScheduler();
    const rendered: string[] = [];

    tailAttemptStream({
      streamPath: filePath,
      lockExists: () => true,
      out: (line) => rendered.push(line),
      schedulePoll: scheduler.schedulePoll,
    });

    const firstEvent = JSON.stringify({
      type: 'assistant',
      timestamp: '2026-09-11T10:00:00.000Z',
      message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: 'a.ts' } }] },
    });
    fs.appendFileSync(filePath, `${firstEvent}\n`);
    scheduler.tick();

    // Visible LIVE, after only the first write — a copied-fixture check cannot show this: the
    // whole file already existed before it was ever tailed.
    assert.equal(rendered.length, 1);
    assert.match(rendered[0], /Read/);

    const secondEvent = JSON.stringify({ type: 'result', subtype: 'success', num_turns: 1 });
    fs.appendFileSync(filePath, `${secondEvent}\n`);
    scheduler.tick();

    assert.equal(rendered.length, 2);
    assert.match(rendered[1], /^result success/);

    const finalLines = fs
      .readFileSync(filePath, 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '');
    assert.deepEqual(rendered, renderStream(finalLines));
  });

  // AC3: the common real-use path — a watcher attaches MINUTES into a live dispatch, when
  // `stream.jsonl` already holds lines. `tailAttemptStream`'s catch-up read must render those
  // pre-existing lines exactly once, and the `initialSize` it hands `followFile` must make the
  // first live tick pick up ONLY what was appended afterwards — never re-reading the catch-up
  // bytes (a duplicate) and never skipping the boundary between them (a gap).
  it('catches up pre-existing lines once, then tails appended lines with none duplicated or skipped', () => {
    const filePath = tempLogPath('stream.jsonl');
    const firstEvent = JSON.stringify({
      type: 'assistant',
      timestamp: '2026-09-11T10:00:00.000Z',
      message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: 'a.ts' } }] },
    });
    fs.writeFileSync(filePath, `${firstEvent}\n`);

    const scheduler = manualScheduler();
    const rendered: string[] = [];

    tailAttemptStream({
      streamPath: filePath,
      lockExists: () => true,
      out: (line) => rendered.push(line),
      schedulePoll: scheduler.schedulePoll,
    });

    // The catch-up read runs synchronously, before any poll tick.
    assert.equal(rendered.length, 1);
    assert.match(rendered[0], /Read/);

    const secondEvent = JSON.stringify({ type: 'result', subtype: 'success', num_turns: 1 });
    fs.appendFileSync(filePath, `${secondEvent}\n`);
    scheduler.tick();

    // Exactly one more line — the appended one, never the pre-existing line again.
    assert.equal(rendered.length, 2);
    assert.match(rendered[1], /^result success/);

    const finalLines = fs
      .readFileSync(filePath, 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '');
    assert.deepEqual(rendered, renderStream(finalLines));
  });
});
