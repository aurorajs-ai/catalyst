/**
 * TDD spec for `scripts/backlog/attempt.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/attempt.test.ts`
 *
 * Covers the per-attempt on-disk record design.md's data layout mandates
 * (`.backlog/.dispatch/<TASK_ID>/intento-<N>/{stream.jsonl,run.log,review.md,meta.json}`) and the
 * three things that hang off it: `countAttempts` feeding guard 5's attempt cap
 * (`specs/backlog-task-dispatcher/spec.md` — "Failure path preserves work before blocking"),
 * `pnpm backlog:watch <id>` having a live `run.log` to tail ("Observability of running and busy
 * dispatch state"), and the stream reader refreshing the lock heartbeat so a live worker's lock is
 * never swept as stale ("Maintenance pass precedes task selection").
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  ATTEMPT_DIR_PATTERN,
  attemptDirPath,
  countAttempts,
  createAttemptDir,
  createAttemptSink,
  hasCloseAttemptBeenEnqueued,
  markCloseAttemptEnqueued,
} from './attempt.js';

const RESULT_LINE = '{"type":"result","subtype":"success","num_turns":3}';

function tempDispatchRoot(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-attempt-'));
}

describe('attemptDirPath', () => {
  it('lays the attempt out as <dispatchRoot>/<taskId>/intento-<N>', () => {
    assert.equal(
      attemptDirPath('/repo/.backlog/.dispatch', 'AU-12', 2),
      '/repo/.backlog/.dispatch/AU-12/intento-2',
    );
  });
});

describe('countAttempts', () => {
  it('is zero for a task that has never been dispatched', () => {
    assert.equal(countAttempts(tempDispatchRoot(), 'AU-12'), 0);
  });

  it('counts the intento-N directories that exist, which is what the attempt cap reads', () => {
    const root = tempDispatchRoot();
    createAttemptDir(root, 'AU-12', 1);
    createAttemptDir(root, 'AU-12', 2);
    assert.equal(countAttempts(root, 'AU-12'), 2);
  });

  it('ignores entries that are not intento-N (a stray file must not inflate the attempt count)', () => {
    const root = tempDispatchRoot();
    createAttemptDir(root, 'AU-12', 1);
    fs.writeFileSync(path.join(root, 'AU-12', 'notes.txt'), 'x');
    assert.equal(countAttempts(root, 'AU-12'), 1);
  });
});

// F3 gap (2026-09-08): the durable enqueue-time marker AU-8 defect 3 depends on had no tests at
// all — `maintenance.test.ts` exercises `recomputeParent` against an in-memory FAKE of these two
// functions (`fakeCloseAttemptFs`), so nothing here ever ran the REAL filesystem implementation.
describe('hasCloseAttemptBeenEnqueued / markCloseAttemptEnqueued', () => {
  it('is false until markCloseAttemptEnqueued is ever called for this task', () => {
    const root = tempDispatchRoot();
    assert.equal(hasCloseAttemptBeenEnqueued(root, 'AU-10'), false);
  });

  it('becomes true, durably, the instant it is marked', () => {
    const root = tempDispatchRoot();
    markCloseAttemptEnqueued(root, 'AU-10');
    assert.equal(hasCloseAttemptBeenEnqueued(root, 'AU-10'), true);
  });

  it('creates the task directory on its own — no prior attempt dir required, since a guard can block a dispatch before beginAttempt ever runs', () => {
    const root = tempDispatchRoot();
    assert.doesNotThrow(() => markCloseAttemptEnqueued(root, 'AU-10'));
    assert.equal(hasCloseAttemptBeenEnqueued(root, 'AU-10'), true);
  });

  it('is idempotent — a re-entered pass can mark it again without throwing', () => {
    const root = tempDispatchRoot();
    markCloseAttemptEnqueued(root, 'AU-10');
    assert.doesNotThrow(() => markCloseAttemptEnqueued(root, 'AU-10'));
    assert.equal(hasCloseAttemptBeenEnqueued(root, 'AU-10'), true);
  });

  it('is scoped per task — marking one task never marks another', () => {
    const root = tempDispatchRoot();
    markCloseAttemptEnqueued(root, 'AU-10');
    assert.equal(hasCloseAttemptBeenEnqueued(root, 'AU-11'), false);
  });

  // The stated invariant this marker's naming depends on (attempt.ts's own JSDoc): the marker must
  // never be counted as an attempt, or guard 5's attempt cap (`countAttempts`) would count a
  // phantom attempt no worker ever ran.
  it('never matches ATTEMPT_DIR_PATTERN, so countAttempts never counts it as an attempt', () => {
    const root = tempDispatchRoot();
    markCloseAttemptEnqueued(root, 'AU-10');

    assert.equal(countAttempts(root, 'AU-10'), 0, 'the marker alone must not read as one attempt');

    createAttemptDir(root, 'AU-10', 1);
    assert.equal(countAttempts(root, 'AU-10'), 1, 'only the real intento-N directory counts');

    const markerEntry = fs
      .readdirSync(path.join(root, 'AU-10'))
      .find((name) => name !== 'intento-1');
    assert.ok(markerEntry, 'the marker file must actually exist alongside the real attempt');
    assert.equal(ATTEMPT_DIR_PATTERN.test(markerEntry as string), false);
  });
});

describe('createAttemptDir', () => {
  it('creates the directory eagerly, so backlog:watch can tail it before the worker emits anything', () => {
    const root = tempDispatchRoot();
    const dir = createAttemptDir(root, 'AU-12', 1);
    assert.ok(fs.existsSync(dir));
    assert.equal(dir, attemptDirPath(root, 'AU-12', 1));
  });

  it('is idempotent, so a re-entered pass never fails on an existing attempt directory', () => {
    const root = tempDispatchRoot();
    createAttemptDir(root, 'AU-12', 1);
    assert.doesNotThrow(() => createAttemptDir(root, 'AU-12', 1));
  });
});

describe('createAttemptSink — writes and heartbeat', () => {
  it('appends every raw line as it arrives, then renders run.log on finish', () => {
    const calls: string[] = [];
    const sink = createAttemptSink({
      appendStreamLine: (line) => calls.push(`append(${line})`),
      writeRunLog: (lines) => calls.push(`runLog(${lines.length} lines)`),
      refreshHeartbeat: () => calls.push('heartbeat'),
      now: () => 0,
      scheduleHeartbeat: () => () => {},
    });

    sink.onLine(RESULT_LINE);
    const collected = sink.finish();

    assert.deepEqual(calls, [`append(${RESULT_LINE})`, 'runLog(1 lines)']);
    assert.deepEqual(collected, [RESULT_LINE]);
  });

  it('beats on a TIMER, not on stream events: a worker that emits nothing still holds its lock', () => {
    const beats: string[] = [];
    let tick: (() => void) | undefined;
    let stopped = false;
    let clock = 0;

    const sink = createAttemptSink({
      appendStreamLine: () => {},
      writeRunLog: () => {},
      refreshHeartbeat: (isoNow) => beats.push(isoNow),
      now: () => clock,
      heartbeatIntervalMs: 30_000,
      scheduleHeartbeat: (fn: () => void, intervalMs: number) => {
        assert.equal(intervalMs, 30_000);
        tick = fn;
        return () => {
          stopped = true;
        };
      },
    });

    const beat = tick as (() => void) | undefined;
    assert.ok(beat, 'the sink must arm the heartbeat timer as soon as it is built');
    clock = 30_000;
    beat();
    clock = 60_000;
    beat();

    assert.deepEqual(beats, [new Date(30_000).toISOString(), new Date(60_000).toISOString()]);
    assert.equal(stopped, false);

    // G1: `finish` renders `run.log` and hands the lines back — it does NOT stop beating. The
    // close that runs next (scoped tests, the reviewer subprocess, the PR) takes minutes, and a
    // frozen `heartbeatAt` past the 10-minute TTL gets the close swept out from under itself.
    sink.finish();
    assert.equal(stopped, false, 'the heartbeat must survive finish and cover the close');

    clock = 90_000;
    beat();
    assert.equal(
      beats.at(-1),
      new Date(90_000).toISOString(),
      'a beat during the close still lands',
    );

    sink.stopHeartbeat();
    assert.equal(
      stopped,
      true,
      'only the explicit stop, once the slot is released, clears the timer',
    );
  });

  it('stopHeartbeat is idempotent: the close calls it in a finally that may run twice', () => {
    let stops = 0;
    const sink = createAttemptSink({
      appendStreamLine: () => {},
      writeRunLog: () => {},
      refreshHeartbeat: () => {},
      now: () => 0,
      scheduleHeartbeat: () => () => {
        stops += 1;
      },
    });

    sink.stopHeartbeat();
    sink.stopHeartbeat();
    assert.equal(stops, 1);
  });

  it('never beats from a stream line — a chatty worker cannot outrun its own TTL either way', () => {
    const beats: string[] = [];
    let clock = 0;
    const sink = createAttemptSink({
      appendStreamLine: () => {},
      writeRunLog: () => {},
      refreshHeartbeat: (isoNow) => beats.push(isoNow),
      now: () => clock,
      heartbeatIntervalMs: 10,
      scheduleHeartbeat: () => () => {},
    });

    clock = 1_000_000;
    sink.onLine('a');
    sink.onLine('b');

    assert.deepEqual(beats, []);
  });

  it('skips blank lines entirely — a spawn flushes them and they are not stream events', () => {
    const appended: string[] = [];
    const sink = createAttemptSink({
      appendStreamLine: (line) => appended.push(line),
      writeRunLog: () => {},
      refreshHeartbeat: () => {},
      now: () => 0,
    });

    sink.onLine('   ');
    sink.onLine('');
    assert.deepEqual(appended, []);
    assert.deepEqual(sink.finish(), []);
  });

  it('renders run.log through render.ts, so a live tail and a post-hoc read show identical lines', () => {
    let rendered: string[] = [];
    const sink = createAttemptSink({
      appendStreamLine: () => {},
      writeRunLog: (lines) => {
        rendered = lines;
      },
      refreshHeartbeat: () => {},
      now: () => 0,
    });

    sink.onLine(RESULT_LINE);
    sink.finish();

    assert.deepEqual(rendered, ['result success turns=3']);
  });
});

describe('createAttemptSink — real filesystem wiring', () => {
  it('writes stream.jsonl line by line and run.log on finish, under the attempt directory', () => {
    const root = tempDispatchRoot();
    const dir = createAttemptDir(root, 'AU-12', 1);
    const sink = createAttemptSink({
      appendStreamLine: (line) => fs.appendFileSync(path.join(dir, 'stream.jsonl'), `${line}\n`),
      writeRunLog: (lines) => fs.writeFileSync(path.join(dir, 'run.log'), `${lines.join('\n')}\n`),
      refreshHeartbeat: () => {},
      now: () => 0,
    });

    sink.onLine(RESULT_LINE);
    assert.equal(fs.readFileSync(path.join(dir, 'stream.jsonl'), 'utf8'), `${RESULT_LINE}\n`);

    sink.finish();
    assert.equal(fs.readFileSync(path.join(dir, 'run.log'), 'utf8'), 'result success turns=3\n');
  });
});
