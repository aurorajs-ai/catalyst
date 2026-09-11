/**
 * attempt.ts — the per-attempt on-disk record under `.backlog/.dispatch/<TASK_ID>/intento-<N>/`,
 * and the stream sink that fills it while the worker runs.
 *
 * design.md's data layout makes this directory the load-bearing artifact of a dispatch, and three
 * separate mechanisms read it back:
 *
 *   - `countAttempts` is where guard 5's attempt cap gets its number — no directories means the
 *     cap can never fire, and a task retries forever;
 *   - `pnpm backlog:watch <id>` tails `stream.jsonl` LIVE (`watch.ts`, T-30), rendering each new
 *     line through the same `renderEvent` `run.log` uses — which is why `createAttemptDir` runs
 *     before the worker starts rather than when the close writes its logs: the directory must exist
 *     for a watcher to find it, well before the first line ever arrives;
 *   - a retry's prompt reads the prior attempt's `review.md` (`prompt.ts`'s `RetryContext`), so a
 *     second attempt does not repeat the mistake the reviewer already named.
 *
 * The sink also carries the lock heartbeat, on a TIMER rather than on stream events. Driving it
 * from the events made "alive" mean "emitting output": a worker legitimately thinking, waiting on a
 * long `pnpm test`, or streaming one enormous event for over ten minutes emitted nothing, its
 * heartbeat went stale, and the maintenance sweep killed a perfectly healthy run. Side effects are
 * injected (`appendStreamLine`, `writeRunLog`, `refreshHeartbeat`, `now`, `scheduleHeartbeat`), so
 * the timer is tested against a fake clock and never a real 30-second wait.
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderStream } from './render.js';

// ── Attempt directory ──────────────────────────────────────────────────────────

/** Shared with `watch.ts`'s `latestAttemptDirName`: one naming convention, one pattern. */
export const ATTEMPT_DIR_PATTERN = /^intento-(\d+)$/;

function attemptDirName(attempt: number): string {
  return `intento-${attempt}`;
}

export function attemptDirPath(dispatchRoot: string, taskId: string, attempt: number): string {
  return path.join(dispatchRoot, taskId, attemptDirName(attempt));
}

/** Counts this task's existing attempts — the number guard 5 caps at `lanes.json`'s `attempts`. */
export function countAttempts(dispatchRoot: string, taskId: string): number {
  const taskDir = path.join(dispatchRoot, taskId);
  if (!fs.existsSync(taskDir)) {
    return 0;
  }
  return fs.readdirSync(taskDir).filter((name) => ATTEMPT_DIR_PATTERN.test(name)).length;
}

/** Creates the attempt directory and returns its path. Called BEFORE the worker starts. */
export function createAttemptDir(dispatchRoot: string, taskId: string, attempt: number): string {
  const dir = attemptDirPath(dispatchRoot, taskId, attempt);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// ── Close-attempt "enqueued once" marker (T-8 defect 3, HIGH, 2026-09-08) ─────────────────────

/**
 * The marker file whose mere presence answers "has this Complex parent's ONE automated close
 * attempt (`parent.ts`'s rules 4/5) ever been ENQUEUED" — durable from the moment rule 4 first
 * fires, unlike `countAttempts` above (which only grows once `createAttemptDir` runs, and that
 * happens LATE: after every guard, after `provisionSlot`, after `prepareSlot`, after `buildLaunch`).
 * See `maintenance.ts`'s `MaintenanceFs.hasCloseAttemptBeenEnqueued` for the four reachable paths
 * this closes — a guard block, an abort before the worker starts, a reconciler crash before it, and
 * the narrow window between releasing the single-flight lock and `beginAttempt` — none of which
 * ever created an `intento-N` directory, and all of which used to leave `attempts` at `0` forever,
 * so the SAME "all children Done, PR unmerged" state re-derived `Queued` on every later pass.
 *
 * Named apart from `intento-N` deliberately: `ATTEMPT_DIR_PATTERN` must never match it, or
 * `countAttempts` (guard 5's attempt cap) would count a phantom attempt no worker ever ran.
 */
const CLOSE_ATTEMPT_ENQUEUED_MARKER = 'close-attempt-enqueued';

function closeAttemptEnqueuedMarkerPath(dispatchRoot: string, taskId: string): string {
  return path.join(dispatchRoot, taskId, CLOSE_ATTEMPT_ENQUEUED_MARKER);
}

/** Whether `markCloseAttemptEnqueued` has ever been called for this task. */
export function hasCloseAttemptBeenEnqueued(dispatchRoot: string, taskId: string): boolean {
  return fs.existsSync(closeAttemptEnqueuedMarkerPath(dispatchRoot, taskId));
}

/**
 * Marks it — called exactly once, the instant `parent.ts`'s rule 4 first derives `Queued` for a
 * Complex parent (`maintenance.ts`'s `recomputeParent`), never from `beginAttempt`: waiting for a
 * worker to actually start is the original T-8 defect 3 bug. Idempotent, so a caller never needs
 * to guard a repeat call — `mkdirSync`'s `recursive: true` and an empty-content overwrite both
 * tolerate it.
 */
export function markCloseAttemptEnqueued(dispatchRoot: string, taskId: string): void {
  const markerPath = closeAttemptEnqueuedMarkerPath(dispatchRoot, taskId);
  fs.mkdirSync(path.dirname(markerPath), { recursive: true });
  fs.writeFileSync(markerPath, '');
}

// ── Stream sink ────────────────────────────────────────────────────────────────

const DEFAULT_HEARTBEAT_INTERVAL_MS = 30_000;

/** Arms a periodic tick and returns the function that stops it. */
export type HeartbeatScheduler = (tick: () => void, intervalMs: number) => () => void;

const defaultScheduleHeartbeat: HeartbeatScheduler = (tick, intervalMs) => {
  const timer = setInterval(tick, intervalMs);
  // Unref'd: the heartbeat must never be the reason the dispatcher process stays alive — the
  // awaited worker already is.
  timer.unref();
  return () => clearInterval(timer);
};

export interface AttemptSinkDeps {
  /** Appends one raw `stream-json` line to `stream.jsonl`. */
  appendStreamLine: (line: string) => void;
  /** Writes the human-rendered `run.log` from the whole session's rendered lines. */
  writeRunLog: (lines: string[]) => void;
  /** Updates the task lock's `heartbeatAt`. */
  refreshHeartbeat: (isoNow: string) => void;
  now: () => number;
  /** Gap between two heartbeat writes; defaults to 30 s. */
  heartbeatIntervalMs?: number;
  /** Injected so tests drive the timer by hand; defaults to an unref'd `setInterval`. */
  scheduleHeartbeat?: HeartbeatScheduler;
}

export interface AttemptSink {
  /** Feed one raw stdout line as it arrives from the worker. Blank lines are ignored. */
  onLine: (line: string) => void;
  /**
   * Renders `run.log` and returns every raw line collected, for outcome classification. Stops
   * READING; the heartbeat deliberately keeps beating — see `stopHeartbeat`.
   */
  finish: () => string[];
  /**
   * Stops the heartbeat timer. Called at the very END of the close, once the slot is released or
   * held — never when the worker exits. The close's own steps (the scoped test run, the reviewer
   * subprocess, `gh pr create`) routinely take longer than the lock's 10-minute TTL, and by then the
   * single-flight lock is already released: a frozen `heartbeatAt` makes the next pass's sweep read
   * this live close as a dead worker, kill it and release its slot mid-PR. Idempotent.
   */
  stopHeartbeat: () => void;
}

/**
 * Builds the sink the dispatcher hands to `spawnWorker`. Each accepted line is persisted
 * immediately (a crashed dispatcher still leaves the transcript on disk), and the heartbeat runs on
 * its own timer from construction until `stopHeartbeat` — the whole window this process owns the
 * slot, worker AND close.
 */
export function createAttemptSink(deps: AttemptSinkDeps): AttemptSink {
  const interval = deps.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
  const schedule = deps.scheduleHeartbeat ?? defaultScheduleHeartbeat;
  const collected: string[] = [];

  const clearTimer = schedule(
    () => deps.refreshHeartbeat(new Date(deps.now()).toISOString()),
    interval,
  );
  let stopped = false;

  return {
    onLine: (line) => {
      if (line.trim().length === 0) {
        return;
      }
      collected.push(line);
      deps.appendStreamLine(line);
    },
    finish: () => {
      deps.writeRunLog(renderStream(collected));
      return collected;
    },
    stopHeartbeat: () => {
      if (stopped) {
        return;
      }
      stopped = true;
      clearTimer();
    },
  };
}
