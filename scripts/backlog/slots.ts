/**
 * slots.ts — worktree slot acquisition/release, dispatch-lock lifecycle, install-check hashing,
 * and branch resolution/preparation.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Slot acquisition and branch resolution",
 * "Lane capacity caps". Two separate on-disk artifacts, per design.md's Component design:
 *
 *   - `slots.json` (the in-memory `SlotRegistry` here): which of the three reusable worktrees
 *     (`dispatch-a|b|c`) is occupied by which task, for which lane — the allocation mutex.
 *   - `locks/<TASK_ID>.json` (the `DispatchLock` shape): PID + heartbeat liveness detail for the
 *     worker CURRENTLY holding that task, used by the maintenance pass to detect a dead worker.
 *
 * Every git interaction goes through an injectable `runGit` callback so this module is
 * unit-testable without a real repository (design.md's Component design, `slots` row: "acquire
 * and release a worktree, lock lifecycle, lockfile-hash install check").
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { LANE_CAPACITY, type DispatchLock, type Lane, type SlotInfo, type SlotRegistry } from './types.js';

// ── Slot acquisition / release (slots.json) ────────────────────────────────────

export type AcquireSlotResult =
  | { kind: 'acquired'; slot: SlotInfo }
  | { kind: 'already-locked' }
  | { kind: 'no-free-slot' };

/**
 * Acquires a free slot for `taskId` on `lane`, respecting `LANE_CAPACITY` and refusing a task
 * that already holds a slot (double-acquire). Returns a NEW registry object; the input is never
 * mutated, so callers (and tests) can compare before/after freely.
 */
export function acquireSlot(lane: Lane, taskId: string, registry: SlotRegistry): AcquireSlotResult {
  if (registry.slots.some((slot) => slot.taskId === taskId)) {
    return { kind: 'already-locked' };
  }

  const busyCount = registry.slots.filter((slot) => slot.lane === lane && slot.taskId !== null).length;
  if (busyCount >= LANE_CAPACITY[lane]) {
    return { kind: 'no-free-slot' };
  }

  const freeIndex = registry.slots.findIndex((slot) => slot.taskId === null);
  if (freeIndex === -1) {
    return { kind: 'no-free-slot' };
  }

  const acquired: SlotInfo = { ...registry.slots[freeIndex], lane, taskId };
  return { kind: 'acquired', slot: acquired };
}

/**
 * Releases the slot holding `taskId`, if any, resetting occupancy but preserving `lockfileHash`
 * (task 3.6: the install-check hash survives across tasks reusing the same slot). Returns a NEW
 * registry; a task not currently holding any slot is a no-op.
 */
export function releaseSlot(taskId: string, registry: SlotRegistry): SlotRegistry {
  return {
    slots: registry.slots.map((slot) =>
      slot.taskId === taskId ? { ...slot, lane: null, taskId: null, pid: null } : slot,
    ),
  };
}

// ── Dispatch lock lifecycle (locks/<TASK_ID>.json) ─────────────────────────────

/**
 * A lock is alive when its owning process still exists AND its heartbeat is within the TTL.
 * `isProcessAlive` is injectable (defaults to a real `process.kill(pid, 0)` probe) so tests can
 * simulate a dead PID without depending on real process ids.
 */
export function isLockAlive(
  lock: DispatchLock,
  now: number,
  ttlMs: number,
  isProcessAlive: (pid: number) => boolean = defaultIsProcessAlive,
): boolean {
  const heartbeatAt = Date.parse(lock.heartbeatAt);
  const expired = now - heartbeatAt > ttlMs;
  if (expired) {
    return false;
  }
  return isProcessAlive(lock.pid);
}

/** Exported so real wiring elsewhere (`dispatch.ts`) can reuse the same PID-liveness probe. */
export function isProcessAlive(pid: number): boolean {
  return defaultIsProcessAlive(pid);
}

function defaultIsProcessAlive(pid: number): boolean {
  try {
    // Signal 0 sends nothing but still throws ESRCH if the PID doesn't exist (or EPERM if it
    // exists but is owned by another user — either way "not throwing" means "exists").
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function lockFilePath(dispatchDir: string, taskId: string): string {
  return path.join(dispatchDir, 'locks', `${taskId}.json`);
}

export function writeLock(dispatchDir: string, lock: DispatchLock): void {
  const file = lockFilePath(dispatchDir, lock.taskId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(lock, null, 2));
}

export function readLock(dispatchDir: string, taskId: string): DispatchLock | null {
  const file = lockFilePath(dispatchDir, taskId);
  if (!fs.existsSync(file)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as DispatchLock;
}

export function releaseLock(dispatchDir: string, taskId: string): void {
  const file = lockFilePath(dispatchDir, taskId);
  if (fs.existsSync(file)) {
    fs.rmSync(file);
  }
}

/** Updates only `heartbeatAt` on an existing lock, leaving every other field untouched. */
export function refreshHeartbeat(dispatchDir: string, taskId: string, heartbeatAt: string): void {
  const lock = readLock(dispatchDir, taskId);
  if (!lock) {
    return;
  }
  writeLock(dispatchDir, { ...lock, heartbeatAt });
}

// ── Install check (lockfile hash) ─────────────────────────────────────────────

/** A slot needs `pnpm install` when its stored hash is missing or differs from the current one. */
export function needsInstall(slot: SlotInfo, currentLockfileHash: string): boolean {
  return slot.lockfileHash !== currentLockfileHash;
}

export function computeLockfileHash(lockfilePath: string): string {
  const content = fs.readFileSync(lockfilePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

// ── Branch resolution and slot preparation ────────────────────────────────────

export interface ResolveBranchInput {
  taskId: string;
  /** The parent task's branch ref, or `null`/`undefined` when this task has no parent. */
  parentBranch?: string | null;
  remoteBranches: string[];
}

export interface ResolveBranchResult {
  ref: string;
  /** `'existing'` on a retry; otherwise the branch to create from — `'main'` or the parent ref. */
  base: 'existing' | 'main' | string;
}

/**
 * Resolves the branch a slot should end up on: reuse the existing remote `task/<id>` branch on a
 * retry, otherwise branch fresh from the parent's branch (a first-time subtask) or from `main` (a
 * first-time non-subtask).
 */
export function resolveBranch(input: ResolveBranchInput): ResolveBranchResult {
  const ref = `task/${input.taskId}`;
  if (input.remoteBranches.includes(ref)) {
    return { ref, base: 'existing' };
  }
  if (input.parentBranch) {
    return { ref, base: input.parentBranch };
  }
  return { ref, base: 'main' };
}

export interface PrepareSlotInput {
  slotPath: string;
  taskId: string;
  parentBranch?: string | null;
  remoteBranches: string[];
  /** Injected so tests can assert the exact command sequence without a real git repository. */
  runGit: (args: string[], cwd: string) => void;
}

/**
 * Prepares a slot for dispatch: hard-reset and clean it, fetch, then check out the resolved
 * branch (an existing remote branch) or create it (from the parent branch or from `main`).
 * Returns the same resolution `resolveBranch` would, so callers get the branch info alongside the
 * side effect.
 */
export function prepareSlot(input: PrepareSlotInput): ResolveBranchResult {
  const { slotPath, runGit } = input;

  runGit(['reset', '--hard'], slotPath);
  runGit(['clean', '-fd'], slotPath);
  runGit(['fetch'], slotPath);

  const resolved = resolveBranch({
    taskId: input.taskId,
    parentBranch: input.parentBranch,
    remoteBranches: input.remoteBranches,
  });

  if (resolved.base === 'existing') {
    runGit(['checkout', resolved.ref], slotPath);
  } else {
    runGit(['checkout', '-b', resolved.ref, resolved.base], slotPath);
  }

  return resolved;
}
