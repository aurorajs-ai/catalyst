/**
 * maintenance.ts — the maintenance pass that runs at the start of every reconciler invocation,
 * before any task is selected for dispatch.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Maintenance pass precedes task selection"
 * (dead-lock sweep, orphan-slot release, merged-PR-to-Done, recompute every parent, commit pending
 * `.backlog/**` changes) and "Manual cancellation kills the worker after saving work";
 * `specs/backlog-task-lifecycle/spec.md` — "Derived parent state" (reused verbatim from
 * `parent.ts`, never re-derived here).
 *
 * `runMaintenance(ctx)` is a single synchronous function; every side effect (reading/writing
 * `slots.json`, reading/removing lock files, PID liveness, the clock, `gh`, `backlog task edit`,
 * and git) is injected through `MaintenanceContext` so this module is unit-testable without a real
 * filesystem, git repository, or process — see design.md's Component design (`maintenance` row).
 *
 * Order, fixed (design.md's Tramo 7 diagram, plus the manual-cancellation and board-commit steps
 * this task's brief adds): (1) sweep dead/expired locks, releasing their slot; (2) release orphan
 * slots (occupied but with no lock at all); (3) move a merged-PR task to `Done`; (4) manual
 * cancellation — save work, THEN kill the worker, THEN release (never any other order, per design.md
 * decision (k)); (5) recompute every parent's derived state via `parent.ts`, writing only on
 * change; (6) commit any pending `.backlog/**` changes with a Conventional Commit message, through
 * the repo's normal (hooked) commit path (design.md decision (l) — Backlog.md's own `auto_commit`
 * stays `false`).
 */
import { deriveParentStatus, type ParentDerivationNode } from './parent.js';
import { isLockAlive } from './slots.js';
import { TASK_STATUS, type DispatchLock, type SlotInfo, type SlotRegistry, type Task, type TaskStatus } from './types.js';

// ── Injected collaborators ─────────────────────────────────────────────────────

export interface MaintenanceFs {
  readSlots(): SlotRegistry;
  writeSlots(registry: SlotRegistry): void;
  readLocks(): DispatchLock[];
  removeLock(taskId: string): void;
}

export interface MaintenanceGh {
  /** True only when the branch has an observed, merged pull request. */
  isPrMerged(branch: string): boolean;
}

export interface MaintenanceBacklog {
  setStatus(taskId: string, status: TaskStatus, comment?: string): void;
}

export interface SaveWipResult {
  pushSucceeded: boolean;
}

export interface MaintenanceGit {
  /** `git status --porcelain -- .backlog` in the main checkout, collapsed to a boolean. */
  hasPendingBacklogChanges(): boolean;
  /** `git add .backlog && git commit -m <message>` through the repo's normal (hooked) path. */
  commitBacklogChanges(message: string): void;
  /** WIP-commits and pushes the worker's current changes on `branch` (manual-cancellation save). */
  saveWipAndPush(branch: string): SaveWipResult;
}

export interface MaintenanceContext {
  now: number;
  /** Lock TTL in ms — a heartbeat older than this is treated as dead even with a live PID. */
  ttlMs: number;
  isPidAlive: (pid: number) => boolean;
  /** A snapshot of every task on the board, as read for this pass. */
  tasks: Task[];
  fs: MaintenanceFs;
  gh: MaintenanceGh;
  backlog: MaintenanceBacklog;
  git: MaintenanceGit;
  killProcess: (pid: number) => void;
}

// ── Result ──────────────────────────────────────────────────────────────────────

export interface RecomputedParent {
  id: string;
  from: TaskStatus;
  to: TaskStatus;
}

export interface MaintenanceResult {
  releasedLocks: string[];
  releasedOrphanSlots: string[];
  movedToDone: string[];
  cancelledWorkers: string[];
  recomputedParents: RecomputedParent[];
  committedBoard: boolean;
}

const branchFor = (taskId: string): string => `task/${taskId}`;

/** Builds the derivation tree `deriveParentStatus` expects, recursing into grandchildren. */
function toDerivationNode(taskId: string, tasksById: Record<string, Task>, gh: MaintenanceGh): ParentDerivationNode {
  const children = Object.values(tasksById).filter((task) => task.parentId === taskId);
  const own = tasksById[taskId];
  if (children.length === 0) {
    return { status: own.status };
  }
  return {
    status: own.status,
    children: children.map((child) => toDerivationNode(child.id, tasksById, gh)),
    ownPrMerged: gh.isPrMerged(branchFor(taskId)),
  };
}

/**
 * Runs the maintenance pass. Pure orchestration over injected collaborators — every mutation
 * (removing a lock, releasing a slot, editing a task's status, committing the board) goes through
 * `ctx`, so a caller building the real context wires real fs/git/gh/backlog, and a test wires
 * recording fakes.
 */
export function runMaintenance(ctx: MaintenanceContext): MaintenanceResult {
  const registry = ctx.fs.readSlots();
  let slots: SlotInfo[] = registry.slots;

  const releaseSlotFor = (taskId: string): void => {
    slots = slots.map((slot) => (slot.taskId === taskId ? { ...slot, lane: null, taskId: null, pid: null } : slot));
  };

  const tasksById: Record<string, Task> = Object.fromEntries(ctx.tasks.map((task) => [task.id, task]));

  // ── Step 1: sweep dead/expired locks ──
  const releasedLocks: string[] = [];
  const aliveLocksByTaskId = new Map<string, DispatchLock>();
  for (const lock of ctx.fs.readLocks()) {
    const alive = isLockAlive(lock, ctx.now, ctx.ttlMs, ctx.isPidAlive);
    if (alive) {
      aliveLocksByTaskId.set(lock.taskId, lock);
      continue;
    }
    ctx.fs.removeLock(lock.taskId);
    releaseSlotFor(lock.taskId);
    releasedLocks.push(lock.taskId);
  }

  // ── Step 2: release orphan slots (occupied, but no lock survived step 1) ──
  const releasedOrphanSlots: string[] = [];
  for (const slot of slots) {
    if (slot.taskId !== null && !aliveLocksByTaskId.has(slot.taskId)) {
      releasedOrphanSlots.push(slot.taskId);
      releaseSlotFor(slot.taskId);
    }
  }

  // ── Step 3: merged PR -> Done ──
  const movedToDone: string[] = [];
  const transitions: string[] = [];
  for (const task of ctx.tasks) {
    if (task.status === TASK_STATUS.IN_PROGRESS && ctx.gh.isPrMerged(branchFor(task.id))) {
      ctx.backlog.setStatus(task.id, TASK_STATUS.DONE, 'PR mergeado: tarea completada.');
      movedToDone.push(task.id);
      transitions.push(`${task.id} -> ${TASK_STATUS.DONE}`);
      tasksById[task.id] = { ...task, status: TASK_STATUS.DONE };
    }
  }

  // ── Step 4: manual cancellation — save, THEN kill, THEN release ──
  const cancelledWorkers: string[] = [];
  for (const [taskId, lock] of aliveLocksByTaskId) {
    const task = tasksById[taskId];
    if (!task || task.status === TASK_STATUS.IN_PROGRESS) {
      continue;
    }
    const { pushSucceeded } = ctx.git.saveWipAndPush(lock.branch);
    if (!pushSucceeded) {
      // Leave the worker running and the slot held: the next pass retries the push (design.md
      // decision (k) — never kill/release before the work is safely saved).
      continue;
    }
    ctx.killProcess(lock.pid);
    ctx.fs.removeLock(taskId);
    releaseSlotFor(taskId);
    cancelledWorkers.push(taskId);
  }

  // ── Step 5: recompute every parent ──
  const recomputedParents: RecomputedParent[] = [];
  const parentIds = Array.from(new Set(ctx.tasks.filter((task) => task.parentId).map((task) => task.parentId as string))).sort();
  for (const parentId of parentIds) {
    const parentTask = tasksById[parentId];
    if (!parentTask) {
      continue; // a declared --parent id absent from this board snapshot: nothing to recompute.
    }
    const node = toDerivationNode(parentId, tasksById, ctx.gh);
    const newStatus = deriveParentStatus(node.children ?? [], node.ownPrMerged ?? false);
    if (newStatus !== null && newStatus !== parentTask.status) {
      ctx.backlog.setStatus(parentId, newStatus);
      recomputedParents.push({ id: parentId, from: parentTask.status, to: newStatus });
      transitions.push(`${parentId} -> ${newStatus}`);
      tasksById[parentId] = { ...parentTask, status: newStatus };
    }
  }

  // ── Step 6: commit pending .backlog/** changes ──
  let committedBoard = false;
  if (ctx.git.hasPendingBacklogChanges()) {
    const summary = transitions.length > 0 ? transitions.join(', ') : 'housekeeping';
    ctx.git.commitBacklogChanges(`chore(backlog): sync board state (${summary})`);
    committedBoard = true;
  }

  ctx.fs.writeSlots({ slots });

  return { releasedLocks, releasedOrphanSlots, movedToDone, cancelledWorkers, recomputedParents, committedBoard };
}
