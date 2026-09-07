/**
 * watch.ts — `pnpm backlog:watch [id]`: tails a running task's human-rendered log, or (with no
 * id) lists busy dispatch slots.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Observability of running and busy dispatch
 * state" (`pnpm backlog:watch AU-12` streams that attempt's rendered log; `pnpm backlog:watch`
 * with no id lists busy slots from `slots.json`). Reads only — never writes board state, a lock,
 * or a slot; a pure spectator over `.backlog/.dispatch/`.
 *
 * The pure helpers (`latestAttemptDirName`, `buildSlotsTable`, `formatSlotsTable`, `readNewBytes`)
 * are unit-tested in `watch.test.ts`. The polling follow loop (`followFile`) and `main` wire real
 * `fs` access around them and are verified manually per tasks.md 3.20 — copy a recorded fixture
 * into a temp `.backlog/.dispatch/<id>/intento-1/run.log` and watch new lines stream as the file
 * grows.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findRepoRoot } from '../_catalog-runtime/repo-root.js';
import { ATTEMPT_DIR_PATTERN } from './attempt.js';
import { resolveContext } from './entry.js';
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
export function buildSlotsTable(slots: readonly SlotInfo[], locks: readonly DispatchLock[]): SlotTableRow[] {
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
  const widths = TABLE_HEADERS.map((_, columnIndex) => Math.max(...grid.map((line) => line[columnIndex].length)));
  return grid.map((line) => line.map((cell, columnIndex) => cell.padEnd(widths[columnIndex])).join('  ').trimEnd()).join('\n');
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

const DEFAULT_POLL_MS = 500;

/** Polls `filePath`'s size and streams newly-appended bytes to `onChunk`. Returns a stoppable timer. */
export function followFile(filePath: string, onChunk: (content: string) => void, pollMs: number = DEFAULT_POLL_MS): NodeJS.Timeout {
  let previousSize = 0;
  try {
    previousSize = fs.statSync(filePath).size;
  } catch {
    previousSize = 0;
  }

  return setInterval(() => {
    let currentSize: number;
    try {
      currentSize = fs.statSync(filePath).size;
    } catch {
      return; // the file may not exist yet (attempt just started) — try again next tick.
    }
    const result = readNewBytes({
      previousSize,
      currentSize,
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
  }, pollMs);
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
  const { mainCheckoutPath } = resolveContext({ cwd: process.cwd(), env: { BACKLOG_CWD: process.env.BACKLOG_CWD }, findRepoRoot });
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
  followFile(runLog, (chunk) => process.stdout.write(chunk));
}

// Guarda de entry-point (mismo patrón que dispatch.ts / release-cli.ts).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
