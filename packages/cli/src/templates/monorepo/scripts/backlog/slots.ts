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
import { type DeclaredBranchLookup, resolveTaskBase } from './guards.js';
import {
  DEFAULT_DISPATCH_LIMITS,
  type DispatchLock,
  type Lane,
  type SlotInfo,
  type SlotRegistry,
} from './types.js';

// ── Slot acquisition / release (slots.json) ────────────────────────────────────

export type AcquireSlotResult =
  { kind: 'acquired'; slot: SlotInfo } | { kind: 'already-locked' } | { kind: 'no-free-slot' };

/**
 * Acquires a free slot for `taskId` on `lane`, respecting the lane's `maxParallel` cap and
 * refusing a task that already holds a slot (double-acquire). Returns a NEW registry object; the
 * input is never mutated, so callers (and tests) can compare before/after freely.
 *
 * `capacity` comes from the loaded `lanes.json` (`dispatchLimitsFrom`); the default is only for a
 * caller with no config in hand, so guard 6 and this acquisition can never disagree on the cap.
 */
export function acquireSlot(
  lane: Lane,
  taskId: string,
  registry: SlotRegistry,
  capacity: Readonly<Record<Lane, number>> = DEFAULT_DISPATCH_LIMITS.capacity,
): AcquireSlotResult {
  if (registry.slots.some((slot) => slot.taskId === taskId)) {
    return { kind: 'already-locked' };
  }

  const busyCount = registry.slots.filter(
    (slot) => slot.lane === lane && slot.taskId !== null,
  ).length;
  if (busyCount >= capacity[lane]) {
    return { kind: 'no-free-slot' };
  }

  // A slot flagged `heldForRecovery` still names its task, so this is an INVARIANT guard rather
  // than a live case: `releaseSlot` preserves the flag deliberately, so any future path that
  // releases without clearing it would hand unpushed work to the next task's `reset --hard`.
  const freeIndex = registry.slots.findIndex(
    (slot) => slot.taskId === null && !slot.heldForRecovery,
  );
  if (freeIndex === -1) {
    return { kind: 'no-free-slot' };
  }

  const acquired: SlotInfo = { ...registry.slots[freeIndex], lane, taskId };
  return { kind: 'acquired', slot: acquired };
}

/**
 * THE release transform, at the level the maintenance sweep works on: a list of entries in, a new
 * list out. Occupancy is reset and `lockfileHash` preserved (task 3.6: the install-check hash
 * survives across tasks reusing the same slot); a task holding no slot is a no-op.
 *
 * Entries rather than a whole registry because maintenance queues its changes as entry transforms
 * and replays them at write time. Both shapes are the SAME transform — a second copy of it in
 * `maintenance.ts` is how "released" quietly came to mean two different things on two paths.
 */
export function releaseSlotEntries(entries: readonly SlotInfo[], taskId: string): SlotInfo[] {
  // `heldForRecovery` deliberately survives a release: only a successful push retry clears it.
  return entries.map((slot) =>
    slot.taskId === taskId ? { ...slot, lane: null, taskId: null, pid: null } : slot,
  );
}

/**
 * The MANUAL rescue transform, addressed by SLOT NAME rather than by task id, and the only one that
 * clears `heldForRecovery` and `recoveryAttempts` outright.
 *
 * It exists because the ordinary release deliberately preserves the hold: only a successful push
 * retry clears it, so work that never reached the remote is never handed to the next task. Once the
 * retries are exhausted (`maintenance.ts`'s `MAX_RECOVERY_ATTEMPTS`) a PERSON owns that slot, and
 * without this transform the only way back into the pool was hand-editing `slots.json`. Addressed
 * by name because the rescuer is looking at the slot, and its task binding is what they are clearing.
 */
export function releaseHeldSlotEntries(entries: readonly SlotInfo[], slotName: string): SlotInfo[] {
  return entries.map((slot) =>
    slot.name === slotName
      ? {
          ...slot,
          lane: null,
          taskId: null,
          pid: null,
          heldForRecovery: false,
          recoveryAttempts: 0,
        }
      : slot,
  );
}

/** `releaseSlotEntries` over a whole registry, for the callers that hold one. Never mutates it. */
export function releaseSlot(taskId: string, registry: SlotRegistry): SlotRegistry {
  return { slots: releaseSlotEntries(registry.slots, taskId) };
}

/** The directory holding `taskId`'s work, or `null` when no slot holds it. */
export function slotPathForTask(registry: SlotRegistry, taskId: string): string | null {
  return registry.slots.find((slot) => slot.taskId === taskId)?.path ?? null;
}

// ── The one registry mutation primitive ───────────────────────────────────────

export interface SlotRegistryStore {
  readSlots(): SlotRegistry;
  writeSlots(registry: SlotRegistry): void;
  /** Runs `body` while holding the registry's exclusive lock — see `createRegistryLock`. */
  withLock: <T>(body: () => T) => T;
}

/**
 * The ONLY way `slots.json` is written. Every writer states its change as a transform of the
 * CURRENT registry, read back inside the lock, instead of writing a whole registry built on a
 * snapshot: two passes legitimately run at once (the single-flight lock is dropped as soon as a
 * slot is taken), so a whole-registry write built on a stale snapshot silently reverted the other
 * pass's release or its `heldForRecovery` flag — losing the only marker saying a slot still holds
 * unpushed work.
 *
 * `mutate` must touch only the fields its caller owns, for the same reason.
 */
export function updateSlots(
  store: SlotRegistryStore,
  mutate: (current: SlotRegistry) => SlotRegistry,
): SlotRegistry {
  return store.withLock(() => {
    const next = mutate(store.readSlots());
    store.writeSlots(next);
    return next;
  });
}

const REGISTRY_LOCK_STALE_MS = 30_000;
const REGISTRY_LOCK_RETRY_MS = 25;
const REGISTRY_LOCK_MAX_WAIT_MS = 5_000;

export interface RegistryLockOptions {
  /** A lock file older than this belonged to a pass that died holding it; it is broken, not awaited. */
  staleMs?: number;
  retryMs?: number;
  maxWaitMs?: number;
  /** Injected only by tests that need to drive contention; the defaults are real `node:fs` calls. */
  openExclusive?: (lockPath: string, owner: string) => void;
  fileAgeMs?: (lockPath: string) => number | null;
  /** The owner nonce currently written in the lock file, or `null` when there is no readable file. */
  readOwner?: (lockPath: string) => string | null;
  removeFile?: (lockPath: string) => void;
  waitSync?: (ms: number) => void;
}

/** Blocks the calling thread. The registry critical section is a couple of file reads long, and the
 * reconciler has nothing useful to do meanwhile — the alternative is making every writer async. */
function defaultWaitSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Builds the `withLock` a real `SlotRegistryStore` uses: an exclusive-create lock file (`wx` fails
 * when it already exists, which is the atomic part), retried briefly, and broken when it is older
 * than `staleMs` — a pass killed mid-write must not deadlock every later one. Released in a
 * `finally`, so a throwing body never leaves the lock behind.
 */
export function createRegistryLock(
  lockPath: string,
  options: RegistryLockOptions = {},
): <T>(body: () => T) => T {
  const staleMs = options.staleMs ?? REGISTRY_LOCK_STALE_MS;
  const retryMs = options.retryMs ?? REGISTRY_LOCK_RETRY_MS;
  const maxWaitMs = options.maxWaitMs ?? REGISTRY_LOCK_MAX_WAIT_MS;
  const openExclusive =
    options.openExclusive ??
    ((target: string, owner: string): void => {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const fd = fs.openSync(target, 'wx');
      try {
        fs.writeSync(fd, owner);
      } finally {
        fs.closeSync(fd);
      }
    });
  const fileAgeMs =
    options.fileAgeMs ??
    ((target: string): number | null => {
      try {
        return Date.now() - fs.statSync(target).mtimeMs;
      } catch {
        return null; // gone between the failed open and this stat: the next attempt will take it.
      }
    });
  const readOwner =
    options.readOwner ??
    ((target: string): string | null => {
      try {
        return fs.readFileSync(target, 'utf8');
      } catch {
        return null; // already gone: nothing of ours left to release.
      }
    });
  const removeFile =
    options.removeFile ?? ((target: string): void => fs.rmSync(target, { force: true }));
  const waitSync = options.waitSync ?? defaultWaitSync;

  return <T>(body: () => T): T => {
    // Identifies THIS acquisition, not this process: two acquisitions by the same pid must still be
    // distinguishable, since the release below only removes a lock that still carries its own nonce.
    const owner = `${process.pid}-${crypto.randomBytes(8).toString('hex')}`;
    const deadline = Date.now() + maxWaitMs;
    for (;;) {
      try {
        openExclusive(lockPath, owner);
        break;
      } catch {
        const age = fileAgeMs(lockPath);
        if (age !== null && age > staleMs) {
          removeFile(lockPath);
          continue;
        }
        if (Date.now() >= deadline) {
          throw new Error(`slots.ts: could not acquire ${lockPath} within ${maxWaitMs}ms`);
        }
        waitSync(retryMs);
      }
    }

    try {
      return body();
    } finally {
      // Only OUR lock. A pass that overran `staleMs` has already had its lock broken and retaken by
      // a successor; deleting the file blindly here would drop the successor's lock while it is
      // still writing, leaving two passes inside the critical section at once.
      if (readOwner(lockPath) === owner) {
        removeFile(lockPath);
      }
    }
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

/**
 * The exclusive lock guarding ONE task's dispatch lock file. Every mutation of that file — the
 * launch write, the heartbeat refresh, the sweep's removal — runs inside it.
 *
 * A one-sided mutex is not a mutex. Moving the heartbeat's READ inside a critical section nothing
 * else entered only excluded a second heartbeat: a `releaseLock` that took no lock still landed
 * between the heartbeat's read and its write, and the write then resurrected a lock for a slot
 * already handed to another task. The pattern is `updateSlots`'s, one file down: state the change as
 * a transform applied under the lock, never as a write built on an earlier read.
 */
function taskLockGuard(dispatchDir: string, taskId: string): <T>(body: () => T) => T {
  return createRegistryLock(`${lockFilePath(dispatchDir, taskId)}.lock`);
}

/** The lock-file options every dispatch-lock mutation shares. `withLock` is injected only by tests. */
export interface DispatchLockOptions {
  withLock?: <T>(body: () => T) => T;
}

export function writeLock(
  dispatchDir: string,
  lock: DispatchLock,
  options: DispatchLockOptions = {},
): void {
  const withLock = options.withLock ?? taskLockGuard(dispatchDir, lock.taskId);
  withLock(() => writeLockFile(dispatchDir, lock));
}

/** The raw write, for the callers already inside the critical section (`refreshHeartbeat`). */
function writeLockFile(dispatchDir: string, lock: DispatchLock): void {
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

export function releaseLock(
  dispatchDir: string,
  taskId: string,
  options: DispatchLockOptions = {},
): void {
  const withLock = options.withLock ?? taskLockGuard(dispatchDir, taskId);
  withLock(() => {
    const file = lockFilePath(dispatchDir, taskId);
    if (fs.existsSync(file)) {
      fs.rmSync(file);
    }
  });
}

export interface RefreshHeartbeatOptions extends DispatchLockOptions {
  /** The pid that must still own the lock. Defaults to this process — see the doc comment. */
  currentPid?: number;
}

/**
 * Updates only `heartbeatAt` on an existing lock, leaving every other field untouched.
 *
 * Read-modify-write UNDER the same per-task lock every OTHER mutation of this file takes
 * (`taskLockGuard`, used by `writeLock` and `releaseLock` too), and the read happens INSIDE that
 * critical section. A plain read-then-write resurrected a lock the maintenance sweep had just
 * removed: the sweep declares an expired worker dead, releases its slot and deletes the lock, and
 * the very next heartbeat wrote the stale object straight back — a lock for a slot already handed to
 * another task, which no later sweep could tell from a live one. Moving only THIS side inside a lock
 * fixed nothing on its own: a remover that took no lock still landed mid-beat.
 *
 * The owner check is the second half of the same guard. Only the reconciler process that wrote the
 * lock beats its heartbeat (`entry.ts` writes `currentPid` there), so a lock naming a DIFFERENT pid
 * belongs to a successor pass that legitimately retook the slot — writing to it would overwrite
 * that pass's own lock with this one's timestamp.
 */
export function refreshHeartbeat(
  dispatchDir: string,
  taskId: string,
  heartbeatAt: string,
  options: RefreshHeartbeatOptions = {},
): void {
  const withLock = options.withLock ?? taskLockGuard(dispatchDir, taskId);
  const currentPid = options.currentPid ?? process.pid;
  try {
    withLock(() => {
      const lock = readLock(dispatchDir, taskId);
      if (!lock || lock.pid !== currentPid) {
        return;
      }
      // The RAW write: this is already inside the critical section, and the public `writeLock`
      // would ask the same lock for the same path — an acquisition that can only time out.
      writeLockFile(dispatchDir, { ...lock, heartbeatAt });
    });
  } catch (error) {
    // Never throws: this runs on an unref'd `setInterval` inside the reconciler (`attempt.ts`), so a
    // throw is an uncaught exception that kills the whole pass mid-worker. A MISSED beat costs
    // nothing by comparison — the TTL is 10 minutes and the tick is 30 seconds, so the next one
    // covers it, and if they all fail the sweep declaring the worker dead is the correct outcome.
    console.error(`slots.ts: could not refresh ${taskId}'s heartbeat; skipping this beat:`, error);
  }
}

// ── Install check (lockfile hash) ─────────────────────────────────────────────

/** A slot needs `pnpm install` when its stored hash is missing or differs from the current one. */
export function needsInstall(slot: SlotInfo, currentLockfileHash: string): boolean {
  return slot.lockfileHash !== currentLockfileHash;
}

/**
 * Hashes ONE lockfile's content. Used for both `pnpm-lock.yaml` (the root install check,
 * `lockfileHash`) and `packages/cli/pnpm-lock.yaml` (the CLI install check, `cliLockfileHash`,
 * T-50) — two SEPARATE calls against two separate files, each stored in its own `SlotInfo` field,
 * never combined into one digest: the two installs are decided and persisted at different points
 * in the dispatch sequence, so a single digest covering both files could not honor either success
 * moment on its own.
 */
export function computeLockfileHash(lockfilePath: string): string {
  const content = fs.readFileSync(lockfilePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

// ── Branch resolution and slot preparation ────────────────────────────────────

export interface ResolveBranchInput {
  taskId: string;
  /** This task's PARENT id — NOT its branch name, `guards.ts`'s `resolveTaskBase` owns that naming
   *  convention — or `undefined` when this task has no parent. Matches `Task.parentId`'s own type
   *  (`types.ts`: `parentId?: string`, never `null`) so passing it through needs no conversion. */
  parentId?: string;
  /**
   * The board's task lookup, for the PARENT's DECLARED branch (`guards.ts`'s `resolveTaskBase`
   * reads `tasksById[parentId]?.declaredBranch` — T-15, 2026-09-09). Optional so a caller with no
   * board in hand (every fixture that predates the declared-branch chain) keeps resolving
   * `task/<parentId>`, exactly as before — never a silently wrong answer, since an absent lookup
   * reads the same as a parent that declared nothing.
   */
  tasksById?: DeclaredBranchLookup;
  remoteBranches: string[];
}

export interface ResolveBranchResult {
  ref: string;
  /**
   * `'existing'` on a retry; otherwise the REMOTE-TRACKING ref to create the branch from —
   * `origin/main`, or `origin/<parent branch>` for a subtask. Remote-tracking because a reusable
   * slot's local `main` is whatever its last fetch left behind, and branching new work off a stale
   * local `main` silently reintroduces days-old code.
   */
  base: 'existing' | string;
}

/**
 * Resolves the branch a slot should end up on: reuse the existing remote `task/<id>` branch on a
 * retry, otherwise branch fresh from the parent's branch (a first-time subtask) or from `main` (a
 * first-time non-subtask) — `guards.ts`'s `resolveTaskBase` is the ONE place that names a task's
 * base and says whether it exists on the remote; this function adds only the retry-reuse case on
 * top of it.
 *
 * THROWS when `resolveTaskBase` reports the parent's branch missing from the remote (T-14,
 * 2026-09-08 — superseding the note below, kept for the history). It used to fall back to
 * `origin/main` silently instead: the parent's branch only exists once the parent itself has been
 * dispatched, and `checkout -b <ref> origin/task/<parent>` against a ref that is not there fails —
 * taking down a pass that had already taken the slot and marked the task `In Progress`.
 * `guards.ts`'s pre-launch guard (`checkParentBranchOnRemote`) now refuses that dispatch before ANY
 * slot is taken, so reaching this function with a missing parent branch is a programming error, not
 * a case to route around: T-4.1 measured the fallback's real cost — `close.ts` never adopted the
 * same fallback, so the two disagreed on this task's base, and the close failed diffing against a
 * ref dispatch never created. Throwing here — caught by `entry.ts`'s dispatch-abort path, same as
 * any other slot-preparation failure — is the honest answer; a silent substitution is not.
 */
export function resolveBranch(input: ResolveBranchInput): ResolveBranchResult {
  const ref = `task/${input.taskId}`;
  if (input.remoteBranches.includes(ref)) {
    return { ref, base: 'existing' };
  }
  const resolution = resolveTaskBase(
    { parentId: input.parentId },
    input.tasksById ?? {},
    input.remoteBranches,
  );
  if (resolution.kind === 'missing-parent-branch') {
    // Fix round B5: this is the LOUDEST failure the resolution chain has — reaching it at all means
    // guard 4b already failed to do its job — so the candidates it computed two lines above must
    // travel into the message, the same way `guards.ts`'s own block comment names them.
    const candidateList =
      resolution.candidates.length > 0
        ? `; remote branches mentioning the parent id: ${resolution.candidates.join(', ')}`
        : '; no remote branch mentions the parent id either';
    throw new Error(
      `slots.ts: ${input.taskId}'s parent branch is missing from the remote (origin/${resolution.branch} not ` +
        `found${candidateList}). guards.ts's pre-launch guard (checkParentBranchOnRemote) should have blocked ` +
        'this dispatch before a slot was ever taken; reaching this point is a programming error.',
    );
  }
  return { ref, base: `origin/${resolution.branch}` };
}

export interface PrepareSlotInput {
  slotPath: string;
  taskId: string;
  /** Matches `Task.parentId`'s own type (`types.ts`: `parentId?: string`, never `null`). */
  parentId?: string;
  /** See `ResolveBranchInput.tasksById` — threaded straight through to `resolveBranch`. */
  tasksById?: DeclaredBranchLookup;
  remoteBranches: string[];
  /** Branch names other worktrees currently have checked out (`git worktree list --porcelain`). */
  branchesCheckedOutElsewhere: readonly string[];
  /** Injected so tests can assert the exact command sequence without a real git repository. */
  runGit: (args: string[], cwd: string) => void;
}

export type PrepareSlotResult =
  | { kind: 'prepared'; ref: string; base: 'existing' | string }
  | { kind: 'branch-in-use'; ref: string };

/**
 * Prepares a slot for dispatch: hard-reset and clean it, fetch `origin`, then force the resolved
 * branch onto its remote-tracking base (`checkout -B <ref> <base>`) — `origin/<ref>` on a retry,
 * `origin/main` or `origin/<parent branch>` the first time. The slot's own stale local branch from a
 * previous task must never win.
 *
 * Refuses instead of throwing when another slot already has that branch checked out: git would
 * fail the checkout anyway, and an exception here would escape the whole reconciler pass. The
 * caller leaves the task `Queued` and logs the reason, so the next pass retries once the other slot
 * releases.
 */
export function prepareSlot(input: PrepareSlotInput): PrepareSlotResult {
  const { slotPath, runGit } = input;

  const resolved = resolveBranch({
    taskId: input.taskId,
    parentId: input.parentId,
    tasksById: input.tasksById,
    remoteBranches: input.remoteBranches,
  });

  if (input.branchesCheckedOutElsewhere.includes(resolved.ref)) {
    return { kind: 'branch-in-use', ref: resolved.ref };
  }

  runGit(['reset', '--hard'], slotPath);
  runGit(['clean', '-fd'], slotPath);
  runGit(['fetch', 'origin', '--prune'], slotPath);

  // `-B` on BOTH branches, never `-b`: a slot that once held this task leaves the local branch
  // behind, and `-b` fails outright on a name that already exists — so the retry died on leftover
  // state of its own making. The base is a remote-tracking ref either way, so forcing is a reset
  // onto the remote truth, not a discard of anything only this slot has.
  const base = resolved.base === 'existing' ? `origin/${resolved.ref}` : resolved.base;
  runGit(['checkout', '-B', resolved.ref, base], slotPath);

  return { kind: 'prepared', ref: resolved.ref, base: resolved.base };
}

// ── Slot provisioning (the worktree does not exist until its first acquisition) ──

export interface ProvisionSlotInput {
  slotPath: string;
  repoRoot: string;
  slotExists: boolean;
  /** From `needsInstall(slot, computeLockfileHash(...))`. */
  needsInstall: boolean;
  run: (command: string, args: string[], cwd: string) => void;
}

export interface ProvisionSlotResult {
  created: boolean;
  installed: boolean;
}

/**
 * Brings a slot into existence on demand, following the root `CLAUDE.md`'s Worktree Gate exactly:
 * create the worktree DETACHED off `origin/main` (`prepareSlot` puts it on the task branch right
 * after, and a detached creation cannot collide with a branch another slot holds), run
 * `scripts/worktree-link.sh` to link the gitignored artifacts a worktree does not inherit
 * (`backend/.keys`, `backend/.env` — without them the backend cannot boot), then `pnpm install`
 * because a worktree installs its OWN dependency tree.
 *
 * This function never touches `packages/cli` — see `provisionCliDependencies` below, called
 * separately (and LATER, after `prepareSlot`) for that.
 *
 * On-demand rather than a bootstrap script: three empty worktrees and three full installs would be
 * paid up front for slots that may never be used, and a missing slot is exactly the state the
 * dispatcher hits after someone prunes `.claude/worktrees/`.
 */
export function provisionSlot(input: ProvisionSlotInput): ProvisionSlotResult {
  if (!input.slotExists) {
    input.run('git', ['fetch', 'origin', '--prune'], input.repoRoot);
    // A slot directory removed by hand leaves git's administrative record of it behind, and
    // `worktree add` then refuses the path as already registered — so the very state this function
    // exists to recover from would block every later dispatch. Pruning first clears the record.
    input.run('git', ['worktree', 'prune'], input.repoRoot);
    input.run(
      'git',
      ['worktree', 'add', input.slotPath, '--detach', 'origin/main'],
      input.repoRoot,
    );
    input.run('bash', ['scripts/worktree-link.sh'], input.slotPath);
  }
  if (input.needsInstall) {
    input.run('pnpm', ['install'], input.slotPath);
  }
  return { created: !input.slotExists, installed: input.needsInstall };
}

export interface NeedsCliInstallInput {
  /**
   * False for a repo with no `packages/cli` of its own. A monorepo GENERATED by this CLI
   * (`packages/cli/src/templates/monorepo/`) has no `packages/` directory at all and its
   * `package.json` declares no CLI dependency — a project generated from it consumes the
   * npm-published `catalyst` binary, never a local one — so this step does not apply there at all.
   */
  hasCliPackage: boolean;
  /**
   * Whether `packages/cli/node_modules` exists in THIS slot. Gitignored
   * (`packages/cli/.gitignore`), so `git clean -fd` (no `-x`) never removes it and a fresh
   * worktree never has it — a condition no lockfile hash can see on its own.
   */
  cliNodeModulesExists: boolean;
  /**
   * This slot's STORED `packages/cli/pnpm-lock.yaml` hash (`SlotInfo.cliLockfileHash`) —
   * `undefined` for a slot registered before this field existed, which never equals any real hash
   * and so correctly fires the install once.
   */
  storedCliLockfileHash: string | null | undefined;
  /**
   * The CURRENT hash of `packages/cli/pnpm-lock.yaml`, or `null` when it could not be read. A
   * `null` here never fires the comparison on its own — mirrors `needsInstall`'s own
   * never-fire-spuriously contract on a failed read.
   */
  currentCliLockfileHash: string | null;
}

/**
 * Decides whether THIS slot needs `packages/cli`'s dependencies (re)installed (T-50): skipped
 * outright when the repo has no `packages/cli` of its own; otherwise fired by
 * `packages/cli/node_modules` being missing, OR the slot's stored CLI lockfile hash differing from
 * the current one. Deliberately independent of the ROOT's own `needsInstall` decision — the two are
 * persisted at different points in the dispatch sequence (see `SlotInfo.cliLockfileHash`'s doc
 * comment), so folding one into the other was the defect this shape replaces. Building the CLI is
 * NOT this decision's concern — see `provisionCliDependencies`'s doc comment for why installing and
 * building are split between the dispatcher and the worker.
 */
export function needsCliInstall(input: NeedsCliInstallInput): boolean {
  if (!input.hasCliPackage) {
    return false;
  }
  if (!input.cliNodeModulesExists) {
    return true;
  }
  return (
    input.currentCliLockfileHash !== null &&
    input.storedCliLockfileHash !== input.currentCliLockfileHash
  );
}

export interface ProvisionCliDependenciesInput {
  slotPath: string;
  /** See `NeedsCliInstallInput.hasCliPackage` — skips this ENTIRE step, dist removal included, when false. */
  hasCliPackage: boolean;
  /** From `needsCliInstall(...)`. */
  needsCliInstall: boolean;
  run: (command: string, args: string[], cwd: string) => void;
}

export interface ProvisionCliDependenciesResult {
  installed: boolean;
}

/**
 * Prepares `packages/cli` in a slot for the WORKER to build — it never builds it itself. Two
 * things happen here, both gated on `hasCliPackage` alone (never on `needsCliInstall`):
 *
 * 1. **Removes `packages/cli/dist`, unconditionally.** `dist` is gitignored
 *    (`packages/cli/.gitignore`), so `prepareSlot`'s `git clean -fd` (no `-x`) never touches it —
 *    without this, a worker inherits the PREVIOUS occupant's build output, produced from THAT
 *    task's sources, while `packages/cli/src` now holds THIS task's. Running the generator against
 *    that mismatch is silently wrong codegen (the wrong templates, or templates one commit behind).
 *    Removing it turns a worker that forgets to rebuild into a LOUD failure (`dist` missing)
 *    instead — a worker's own task must run `pnpm cli:build` before `node
 *    packages/cli/bin/run.js` (stated in `frontier-worker-addendum.md`, the only lane with either
 *    grant, T-48).
 * 2. **Installs `packages/cli`'s dependencies, only when `needsCliInstall` says to.**
 *    `packages/cli` is deliberately NOT a pnpm workspace member (root `CLAUDE.md`, D8), so
 *    `provisionSlot`'s root `pnpm install` never reaches it.
 *
 * The caller MUST invoke this AFTER `prepareSlot` has already run `reset --hard` / `clean -fd` /
 * `checkout -B` — never before. `provisionSlot` runs BEFORE `prepareSlot` (the worktree may not
 * even exist yet), so acting on `packages/cli` there would touch whatever tree the slot's PREVIOUS
 * occupant left behind — not necessarily the one git just restored for THIS task, since `prepareSlot`
 * is what actually performs that restoration. That said, "after `prepareSlot`" only removes the
 * PREVIOUS OCCUPANT's tree from the picture — it does not guarantee the checked-out tree is
 * otherwise clean for the CURRENT task: a retry reuses the same `task/T-nn` branch, which may
 * already carry commits from an earlier attempt (the close saves and pushes work before blocking,
 * even on `scope-check-failed`), and a subtask's base is `origin/task/<parent>` — another worker's
 * own tree, not this task's. `packages/cli/package.json` itself also stays editable by the lane's
 * `Edit(./**)` grant — the security-surface deny list only names the bare `package.json`, never
 * that nested path — so a legitimate edit there is expected, not a leak this ordering closes.
 *
 * This function only ever installs — it never runs `pnpm cli:build`. Building stays with the
 * WORKER: the frontier lane already grants `Bash(pnpm cli:build:*)` (T-48), and only a task's own
 * worker knows whether that task needs the generator at all. A dispatcher that also built the CLI
 * would risk running whatever a worker legitimately wrote into `packages/cli/package.json`'s
 * `scripts` — the same "dispatcher executes a worker's own code" risk the ordering above closes
 * for `pnpm install`'s lifecycle scripts; extending that execution to a full build was never
 * necessary once the worker can do it itself.
 */
export function provisionCliDependencies(
  input: ProvisionCliDependenciesInput,
): ProvisionCliDependenciesResult {
  if (!input.hasCliPackage) {
    return { installed: false };
  }
  input.run('rm', ['-rf', 'packages/cli/dist'], input.slotPath);
  if (input.needsCliInstall) {
    input.run('pnpm', ['--dir', 'packages/cli', 'install'], input.slotPath);
  }
  return { installed: input.needsCliInstall };
}

export interface ReleaseSlotAndDetachInput {
  taskId: string;
  /** The directory holding this task's work, or `null` when no slot holds it. */
  slotPath: string | null;
  runGit: (args: string[], cwd: string) => void;
  /** `slots.ts`'s single mutation primitive, bound to the real registry by the caller. */
  updateSlots: (mutate: (current: SlotRegistry) => SlotRegistry) => unknown;
}

/**
 * THE release procedure: detach the worktree, THEN clear the registry entry. Every path that gives
 * a slot back goes through it — the close's `release-slot` step, the abort path, the branch-in-use
 * handback, the maintenance sweeps.
 *
 * Detaching is not an optimisation of the close: git refuses to check a branch out in two
 * worktrees, so a slot released while still sitting on `task/T-nn` makes EVERY later dispatch of
 * that task hit `branch-in-use` — and since a pass dispatches one task at a time, the whole queue
 * starves behind it. Detach failures are swallowed (`detachSlot`), and the registry entry is
 * cleared regardless: a slot left marked busy is the worse half of the same failure.
 */
export function releaseSlotAndDetach(input: ReleaseSlotAndDetachInput): void {
  if (input.slotPath === null) {
    console.error(
      `slots.ts: ${input.taskId} holds no slot to detach; clearing its registry entry only.`,
    );
  } else {
    detachSlot(input.slotPath, input.runGit);
  }
  input.updateSlots((current) => releaseSlot(input.taskId, current));
}

/**
 * Leaves a released slot on a detached HEAD. Without it the slot keeps `task/T-nn` checked out
 * forever, and git refuses to check that same branch out in any OTHER worktree — so a retry that
 * lands on a different slot fails on a branch nobody is using. Never throws: a slot that cannot be
 * detached is a logging matter, not a reason to abort a close that already saved its work.
 */
export function detachSlot(slotPath: string, runGit: (args: string[], cwd: string) => void): void {
  try {
    runGit(['checkout', '--detach'], slotPath);
  } catch (error) {
    console.error(`slots.ts: could not detach ${slotPath}:`, error);
  }
}
