/**
 * watch.ts — `pnpm backlog:watch [id]`: tails a running task's human-rendered log, or (with no
 * id) lists busy dispatch slots.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Observability of running and busy dispatch
 * state" (`pnpm backlog:watch AU-12` streams that attempt's rendered log; `pnpm backlog:watch`
 * with no id lists busy slots from `slots.json`). Reads only — never writes board state, a lock,
 * or a slot; a pure spectator over `.backlog/.dispatch/`.
 *
 * The pure helpers (`latestAttemptDirName`, `buildSlotsTable`, `formatSlotsTable`, `readNewBytes`,
 * `followTick`) are unit-tested in `watch.test.ts`. So is the poll-scheduling glue in `followFile`
 * itself — the stop-on-lock-disappearance loop, its `onExit` callback, and the default "no
 * `lockExists` option means never stop" behaviour — via an injectable `schedulePoll` (mirrors
 * `attempt.ts`'s `HeartbeatScheduler`) that lets a test drive one tick by hand instead of waiting on
 * a real interval. Only `main`'s argv parsing and console wiring are still verified manually per
 * tasks.md 3.20 — copy a recorded fixture into a temp `.backlog/.dispatch/<id>/intento-1/run.log`
 * and watch new lines stream as the file grows.
 *
 * AU-8 point 1: `followFile` used to be a bare `setInterval` with no exit condition at all — two
 * watchers were measured six hours orphaned after their task's dispatch had already finished,
 * because nothing ever told the poller to stop. It now stops on its own once the task's lock file
 * (`locks/<TASK_ID>.json`) disappears — the close removes it as its very last step (`releaseLock`,
 * `entry.ts`), so "the lock is gone" means "there is nothing left to tail" — but it flushes
 * whatever `run.log` holds at THAT tick before stopping: a watcher that noticed the lock was gone
 * and exited without reading the file's final growth would lose exactly the tail of the log, which
 * is where a failure's explanation usually lives. `followTick` is the pure step that makes both
 * halves — "read what's new" and "stop after this read" — one atomic decision instead of two racy
 * ones.
 *
 * AU-8 defect 9 (2026-09-08 hardening): a missing `run.log` used to make a tick bail out via
 * `catch { return; }` BEFORE `followTick` — and therefore `lockExists` — was ever consulted.
 * `run.log` is written exactly once, by `sink.finish()` (`attempt.ts`), and two paths remove the
 * lock without ever calling it: `abortDispatch` (`entry.ts`) and the maintenance dead-worker sweep.
 * A watcher started on a task whose dispatch aborts before the worker ever streamed a line — a
 * failed `pnpm install`, say — therefore polled forever, the exact six-hour orphan AC1 exists to
 * kill. A missing file now reads as "no growth" instead of skipping the tick, so the lock is still
 * checked and the watcher still stops.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findRepoRoot } from '../_catalog-runtime/repo-root.js';
import { ATTEMPT_DIR_PATTERN } from './attempt.js';
import { resolveContext } from './entry.js';
import { lockFilePath } from './slots.js';
import type { DispatchLock, SlotInfo, SlotRegistry } from './types.js';

const DISPATCH_SUBDIR = '.backlog/.dispatch';

// ── latestAttemptDirName ────────────────────────────────────────────────────────

/** Picks the highest-numbered `intento-N` entry among a task's dispatch directory listing. */
export function latestAttemptDirName(entries: readonly string[]): string | null {
  const attempts = entries
    .map((name) => ({ name, match: ATTEMPT_DIR_PATTERN.exec(name) }))
    .filter((entry): entry is { name: string; match: RegExpExecArray } => entry.match !== null)
    .map((entry) => ({ name: entry.name, n: Number(entry.match[1]) }));

  if (attempts.length === 0) {
    return null;
  }
  return attempts.sort((a, b) => b.n - a.n)[0].name;
}

// ── busy-slots table ────────────────────────────────────────────────────────────

export interface SlotTableRow {
  slot: string;
  task: string;
  lane: string;
  pid: string;
  started: string;
}

/** Every occupied slot, matched to its lock (if still present) for the `started` timestamp. */
export function buildSlotsTable(
  slots: readonly SlotInfo[],
  locks: readonly DispatchLock[],
): SlotTableRow[] {
  return slots
    .filter((slot): slot is SlotInfo & { taskId: string } => slot.taskId !== null)
    .map((slot) => {
      const lock = locks.find((candidate) => candidate.taskId === slot.taskId);
      return {
        slot: slot.name,
        task: slot.taskId,
        lane: slot.lane ?? '',
        pid: slot.pid !== null ? String(slot.pid) : '',
        started: lock?.startedAt ?? '',
      };
    });
}

const TABLE_HEADERS = ['slot', 'task', 'lane', 'pid', 'started'] as const;

/** Renders an aligned, space-padded table — or a friendly message when nothing is busy. */
export function formatSlotsTable(rows: readonly SlotTableRow[]): string {
  if (rows.length === 0) {
    return 'No busy slots.';
  }
  const grid = [TABLE_HEADERS, ...rows.map((row) => TABLE_HEADERS.map((header) => row[header]))];
  const widths = TABLE_HEADERS.map((_, columnIndex) =>
    Math.max(...grid.map((line) => line[columnIndex].length)),
  );
  return grid
    .map((line) =>
      line
        .map((cell, columnIndex) => cell.padEnd(widths[columnIndex]))
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
}

// ── tail -f-like follow ─────────────────────────────────────────────────────────

export interface ReadNewBytesInput {
  previousSize: number;
  currentSize: number;
  readRange: (start: number) => string;
}

export interface ReadNewBytesResult {
  content: string;
  newSize: number;
}

/**
 * The pure step behind a `tail -f`-like follow: if the file grew, read exactly the new range and
 * report the new size; if it did not grow (including a shrink — a rotated/truncated file, treated
 * as "nothing new" rather than a negative read), report no content and keep the old size so the
 * caller notices the shrink on its next real `stat` rather than under-reading here.
 */
export function readNewBytes(input: ReadNewBytesInput): ReadNewBytesResult {
  if (input.currentSize <= input.previousSize) {
    return { content: '', newSize: input.previousSize };
  }
  return { content: input.readRange(input.previousSize), newSize: input.currentSize };
}

export interface FollowTickInput {
  previousSize: number;
  currentSize: number;
  /** Whether the task's dispatch lock file is STILL there at the moment of this tick. */
  lockExists: boolean;
  readRange: (start: number) => string;
}

export interface FollowTickResult {
  content: string;
  newSize: number;
  /**
   * True once this tick has both read whatever growth there was AND found the lock gone — the
   * caller stops polling AFTER this tick, never instead of it. `attempt.ts`'s `finish()` renders
   * the whole `run.log` and `entry.ts`'s close removes the lock only at the very end, once the
   * slot is released or held (`stopHeartbeat`) — so by the time the lock disappears, the file
   * already holds everything there is to hold, and this same tick's `readNewBytes` step is what
   * catches it.
   */
  done: boolean;
}

/**
 * The pure step behind the stop-on-lock-disappearance follow: reads whatever grew (via
 * `readNewBytes`) and reports whether this was the LAST read the caller should make. Folding both
 * decisions into one tick — rather than checking the lock separately, before or after the read — is
 * what guarantees the tail of the log is never lost: a caller that checked the lock FIRST and
 * skipped reading once it was gone would exit having thrown away exactly the growth this tick was
 * meant to flush.
 */
export function followTick(input: FollowTickInput): FollowTickResult {
  const { content, newSize } = readNewBytes(input);
  return { content, newSize, done: !input.lockExists };
}

const DEFAULT_POLL_MS = 500;

/** Arms a periodic tick and returns the function that stops it — mirrors `attempt.ts`'s `HeartbeatScheduler`, injected so a test drives one tick by hand instead of waiting on a real interval. */
export type PollScheduler = (tick: () => void, intervalMs: number) => () => void;

const defaultSchedulePoll: PollScheduler = (tick, intervalMs) => {
  const timer = setInterval(tick, intervalMs);
  return () => clearInterval(timer);
};

export interface FollowFileOptions {
  pollMs?: number;
  /**
   * Whether the task's lock is still there — checked once per tick, after the read, per
   * `followTick`'s ordering. Omitted (the default) means "no exit condition", which is what a
   * caller with nothing lock-shaped to watch (a plain log tail, a test) gets: `followFile` then
   * behaves exactly as it did before this option existed, polling forever until the caller stops it
   * itself.
   */
  lockExists?: () => boolean;
  /** Called once, after the FINAL chunk (if any) has already reached `onChunk`, right before the poll stops. */
  onExit?: () => void;
  /** Injected so tests drive the poll tick by hand; defaults to a real `setInterval`. */
  schedulePoll?: PollScheduler;
}

/**
 * Polls `filePath`'s size and streams newly-appended bytes to `onChunk`. Returns the function that
 * stops the poll (mostly for tests and a caller that wants to stop early) — a real caller with
 * `options.lockExists` set does not need to hold onto it, since the loop stops itself.
 */
export function followFile(
  filePath: string,
  onChunk: (content: string) => void,
  options: FollowFileOptions = {},
): () => void {
  const pollMs = options.pollMs ?? DEFAULT_POLL_MS;
  const schedulePoll = options.schedulePoll ?? defaultSchedulePoll;
  let previousSize = 0;
  try {
    previousSize = fs.statSync(filePath).size;
  } catch {
    previousSize = 0;
  }

  const stopPolling = schedulePoll(() => {
    let currentSize: number;
    try {
      currentSize = fs.statSync(filePath).size;
    } catch {
      // AU-8 defect 9: the file may not exist YET (attempt just started), or may never exist AT
      // ALL — `abortDispatch` (entry.ts) and the maintenance dead-worker sweep both remove the
      // task's lock without ever calling `sink.finish()` (attempt.ts), the only thing that writes
      // `run.log`. Treat a missing file as "no growth" rather than skipping the tick, so
      // `lockExists` below is still consulted this tick — otherwise a watcher whose target file
      // never appears polls forever even after the lock (and the task) is long gone.
      currentSize = previousSize;
    }
    const result = followTick({
      previousSize,
      currentSize,
      // No `lockExists` at all means "never stop" — this is what keeps a caller with nothing
      // lock-shaped to watch working exactly as before this option existed.
      lockExists: options.lockExists ? options.lockExists() : true,
      readRange: (start) => {
        const fd = fs.openSync(filePath, 'r');
        try {
          const buffer = Buffer.alloc(currentSize - start);
          fs.readSync(fd, buffer, 0, buffer.length, start);
          return buffer.toString('utf8');
        } finally {
          fs.closeSync(fd);
        }
      },
    });
    if (result.content) {
      onChunk(result.content);
    }
    previousSize = result.newSize;
    if (result.done) {
      stopPolling();
      options.onExit?.();
    }
  }, pollMs);
  return stopPolling;
}

// ── main ────────────────────────────────────────────────────────────────────────

function readSlotRegistry(dispatchDir: string): SlotRegistry {
  const slotsPath = path.join(dispatchDir, 'slots.json');
  if (!fs.existsSync(slotsPath)) {
    return { slots: [] };
  }
  return JSON.parse(fs.readFileSync(slotsPath, 'utf8')) as SlotRegistry;
}

function readAllLocks(dispatchDir: string): DispatchLock[] {
  const locksDir = path.join(dispatchDir, 'locks');
  if (!fs.existsSync(locksDir)) {
    return [];
  }
  return fs
    .readdirSync(locksDir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(fs.readFileSync(path.join(locksDir, name), 'utf8')) as DispatchLock);
}

function main(): void {
  const { mainCheckoutPath } = resolveContext({
    cwd: process.cwd(),
    env: { BACKLOG_CWD: process.env.BACKLOG_CWD },
    findRepoRoot,
  });
  const dispatchDir = path.join(mainCheckoutPath, DISPATCH_SUBDIR);
  const taskId = process.argv[2];

  if (!taskId) {
    const rows = buildSlotsTable(readSlotRegistry(dispatchDir).slots, readAllLocks(dispatchDir));
    console.log(formatSlotsTable(rows));
    return;
  }

  const taskDir = path.join(dispatchDir, taskId);
  if (!fs.existsSync(taskDir)) {
    console.error(`backlog:watch: no dispatch directory for ${taskId} (${taskDir})`);
    process.exitCode = 1;
    return;
  }

  const latest = latestAttemptDirName(fs.readdirSync(taskDir));
  if (!latest) {
    console.error(`backlog:watch: no intento-N directory under ${taskDir}`);
    process.exitCode = 1;
    return;
  }

  const runLog = path.join(taskDir, latest, 'run.log');
  console.log(`Tailing ${runLog} ...`);
  if (fs.existsSync(runLog)) {
    process.stdout.write(fs.readFileSync(runLog, 'utf8'));
  }

  // AU-8 point 1: stop on our own once the task's lock is gone, instead of polling forever — two
  // watchers were measured six hours orphaned after their task had already finished.
  const lockPath = lockFilePath(dispatchDir, taskId);
  followFile(runLog, (chunk) => process.stdout.write(chunk), {
    lockExists: () => fs.existsSync(lockPath),
    onExit: () => {
      console.log(`\nbacklog:watch: ${taskId}'s lock is gone; the attempt finished.`);
    },
  });
}

// Guarda de entry-point (mismo patrón que dispatch.ts / release-cli.ts).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
