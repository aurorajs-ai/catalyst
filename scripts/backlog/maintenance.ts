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
 * this task's brief adds): (0) retry the pushes a previous pass could not complete, freeing the
 * slots they held, bounded by `MAX_RECOVERY_ATTEMPTS` after which the slot is left to a person;
 * (1) sweep dead/expired locks — kill a hung worker first, SAVE its work, then
 * release its slot (or hold the slot when the push failed) and block the task; (2) release orphan
 * slots (occupied but with no lock at all, and not held for recovery); (3) move a merged-PR task to
 * `Done`; (4) manual cancellation — save work, THEN kill the worker, THEN release (never any other
 * order, per design.md decision (k)); (5) recompute every parent's derived state via `parent.ts`,
 * writing only on change — skipped whole when `boardComplete` is false; (6) commit any pending `.backlog/**` changes with a Conventional Commit
 * message and `--no-verify` (design.md decision (l) — Backlog.md's own `auto_commit` stays
 * `false`). `--no-verify` for the same reason every other dispatcher-authored commit carries it:
 * the hooks a commit would run are files in a working tree a dispatched worker may have just
 * written, and running them here would execute that code as the dispatcher.
 */
import { deriveParentStatus, type ParentDerivationNode } from './parent.js';
import { isLockAlive, releaseSlotEntries } from './slots.js';
import { TASK_STATUS, type DispatchLock, type SlotInfo, type SlotRegistry, type Task, type TaskStatus } from './types.js';

// ── Injected collaborators ─────────────────────────────────────────────────────

export interface MaintenanceFs {
  readSlots(): SlotRegistry;
  /**
   * `slots.ts`'s single mutation primitive, bound to the real registry: re-reads the file under an
   * exclusive lock, applies `mutate` to what it finds THERE, and writes the result. The sweep must
   * never write a whole registry built on the snapshot it read at its start — a second pass
   * legitimately acquires or releases a slot meanwhile, and that write would be reverted.
   */
  updateSlots(mutate: (current: SlotRegistry) => SlotRegistry): SlotRegistry;
  readLocks(): DispatchLock[];
  removeLock(taskId: string): void;
}

export interface MaintenanceGh {
  /** True only when the branch has an observed, merged pull request. */
  isPrMerged(branch: string): boolean;
}

export interface MaintenanceBacklog {
  setStatus(taskId: string, status: TaskStatus, comment?: string): void;
  /** Records a comment WITHOUT moving the task — for news a person needs but that decides nothing. */
  comment(taskId: string, comment: string): void;
}

export interface SaveWipResult {
  pushSucceeded: boolean;
}

export interface MaintenanceGit {
  /** `git status --porcelain -- .backlog` in the main checkout, collapsed to a boolean. */
  hasPendingBacklogChanges(): boolean;
  /** `git add .backlog && git commit -m <message>` in the main checkout. */
  commitBacklogChanges(message: string): void;
  /** WIP-commits and pushes the worker's current changes on `branch` (manual-cancellation save). */
  saveWipAndPush(branch: string): SaveWipResult;
  /**
   * Leaves the slot at `slotPath` on a detached HEAD. Every release the sweep performs calls it:
   * git refuses a branch checked out in two worktrees, so a slot released while still on
   * `task/AU-nn` makes every later dispatch of that task hit `branch-in-use` — and with one task
   * dispatched per pass, the whole queue starves behind it. Never throws.
   */
  detachSlot(slotPath: string): void;
}

export interface MaintenanceContext {
  now: number;
  /** Lock TTL in ms — a heartbeat older than this is treated as dead even with a live PID. */
  ttlMs: number;
  isPidAlive: (pid: number) => boolean;
  /** A snapshot of every task on the board, as read for this pass. */
  tasks: Task[];
  /**
   * Whether that snapshot is the WHOLE board. False when `backlog task list` failed outright, or
   * when any single `task view` threw and its id was dropped (`dispatch.ts`'s `loadBoard`).
   *
   * It gates every inference this pass would otherwise draw from a task's ABSENCE. "Not on the
   * board" means "a person deleted it" only when the board was read in full; on a partial read the
   * same absence is a CLI failure, and step 4 reading it as a cancellation killed every live worker
   * at once. Step 5 is skipped for the same reason from the other direction: a parent's state is
   * derived from the full set of its children, and half a set derives a wrong answer confidently.
   */
  boardComplete: boolean;
  fs: MaintenanceFs;
  gh: MaintenanceGh;
  backlog: MaintenanceBacklog;
  git: MaintenanceGit;
  killProcess: (pid: number) => void;
  /** Desktop notification. Used only where the sweep gives up and needs a person to look. */
  notify: (title: string, body: string) => void;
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
  /** Slots whose pending push finally succeeded this pass, and were then released. */
  recoveredPushes: string[];
  /** Slots left held because their work could not be pushed — never reassigned until it is. */
  heldForRecovery: string[];
  /** Tasks whose push retries hit `MAX_RECOVERY_ATTEMPTS` this pass: a person must rescue them. */
  exhaustedRecoveries: string[];
  /**
   * The registry AFTER every release this pass performed. The caller must use THIS for slot
   * acquisition: reading `slots.json` again before maintenance ran (or using the snapshot it was
   * given) sees a slot as busy that this very pass just freed, so the task waits a whole interval
   * for a slot that is already available.
   */
  slots: SlotRegistry;
}

const branchFor = (taskId: string): string => `task/${taskId}`;

/**
 * How many times a pending push is retried before the sweep stops and hands the slot to a person.
 * Three, matching the dispatch attempt cap: a push that failed three times is failing for a reason
 * no further retry addresses, and retrying forever keeps one of three slots permanently out of the
 * pool while saying nothing about it.
 */
export const MAX_RECOVERY_ATTEMPTS = 3;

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

export interface RecomputeParentInput {
  parentId: string;
  /** The board snapshot, keyed by id — children are found by their `parentId`. */
  tasksById: Record<string, Task>;
  gh: MaintenanceGh;
  /** Only `setStatus` is used: a derivation either moves the parent or does nothing at all. */
  backlog: Pick<MaintenanceBacklog, 'setStatus'>;
}

/**
 * Recomputes ONE parent's derived state and writes it only if it changed. Exported because the
 * dispatch close's `recompute-parent` step needs it synchronously — a subtask that just finished
 * must move its parent before anyone looks at the board, not on whatever pass comes next (spec:
 * "Dispatch close ordering"). `runMaintenance`'s own step 5 is this same function over every
 * parent, so the derivation has one implementation and one set of tests.
 */
export function recomputeParent(input: RecomputeParentInput): RecomputedParent | null {
  const parentTask = input.tasksById[input.parentId];
  if (!parentTask) {
    return null; // a declared --parent id absent from this board snapshot: nothing to recompute.
  }

  const node = toDerivationNode(input.parentId, input.tasksById, input.gh);
  const newStatus = deriveParentStatus(node.children ?? [], node.ownPrMerged ?? false);
  if (newStatus === null || newStatus === parentTask.status) {
    return null;
  }

  input.backlog.setStatus(input.parentId, newStatus);
  return { id: input.parentId, from: parentTask.status, to: newStatus };
}

/**
 * The `Blocked` comment a swept dead worker leaves behind: what happened, where the work is, and
 * whether it survived — the three things a person needs before deciding to re-queue.
 */
function deadWorkerComment(lock: DispatchLock, workSaved: boolean): string {
  const pid = lock.workerPid ?? lock.pid;
  return `el worker murió sin cerrar (pid ${pid}); rama ${lock.branch}; trabajo guardado: ${workSaved ? 'sí' : 'no'}`;
}

/** Header + body for the board commit. One line per transition in the body, header stays short. */
export function buildBoardCommitMessage(transitions: readonly string[]): string {
  if (transitions.length === 0) {
    return 'chore(backlog): sync board state (housekeeping)';
  }
  if (transitions.length === 1) {
    return `chore(backlog): sync board state (${transitions[0]})`;
  }
  // commitlint caps the HEADER at 100 characters, and a pass that moved eight tasks would blow past
  // it with a comma list — so the header counts, and the body enumerates.
  return [`chore(backlog): sync board state (${transitions.length} transitions)`, '', ...transitions].join('\n');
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

  // Every slot change is recorded as a TRANSFORM as well as applied to the local snapshot the rest
  // of the pass decides on. The snapshot answers "what does this pass still have to do"; the
  // transforms are replayed against the registry as it is at write time (see the single
  // `updateSlots` call at the end), so a slot another pass touched meanwhile keeps its change.
  const pendingTransforms: Array<(slots: SlotInfo[]) => SlotInfo[]> = [];
  const applySlotChange = (transform: (slots: SlotInfo[]) => SlotInfo[]): void => {
    pendingTransforms.push(transform);
    slots = transform(slots);
  };

  const releaseSlotFor = (taskId: string): void => {
    // Detach FIRST and eagerly, against the snapshot that still names the slot: the registry write
    // is replayed at the end of the pass, and by then this entry no longer says where the work is.
    const slotPath = slots.find((slot) => slot.taskId === taskId)?.path;
    if (slotPath) {
      ctx.git.detachSlot(slotPath);
    }
    applySlotChange((entries) => releaseSlotEntries(entries, taskId));
  };
  const holdForRecovery = (taskId: string): void => {
    applySlotChange((entries) => entries.map((slot) => (slot.taskId === taskId ? { ...slot, heldForRecovery: true } : slot)));
  };
  const clearRecoveryHold = (slotName: string): void => {
    applySlotChange((entries) =>
      entries.map((slot) => (slot.name === slotName ? { ...slot, heldForRecovery: false, recoveryAttempts: 0 } : slot)),
    );
  };
  const countRecoveryAttempt = (slotName: string, attempts: number): void => {
    applySlotChange((entries) =>
      entries.map((slot) => (slot.name === slotName ? { ...slot, recoveryAttempts: attempts } : slot)),
    );
  };

  // `gh pr view` is a network round-trip per branch, and the same branch is asked about by step 3
  // and again by every parent derivation below. One answer per branch per pass.
  const prMergedCache = new Map<string, boolean>();
  const gh: MaintenanceGh = {
    isPrMerged: (branch) => {
      const cached = prMergedCache.get(branch);
      if (cached !== undefined) {
        return cached;
      }
      const merged = ctx.gh.isPrMerged(branch);
      prMergedCache.set(branch, merged);
      return merged;
    },
  };

  const tasksById: Record<string, Task> = Object.fromEntries(ctx.tasks.map((task) => [task.id, task]));
  const transitions: string[] = [];

  // ── Step 0: retry the pushes a previous pass could not complete ──
  // Runs FIRST so a slot whose work finally reached the remote is available to this same pass's
  // task selection. A slot marked in THIS pass is not retried here — it just failed.
  const recoveredPushes: string[] = [];
  const exhaustedRecoveries: string[] = [];
  for (const slot of slots) {
    if (!slot.heldForRecovery || !slot.taskId) {
      continue;
    }
    const taskId = slot.taskId;
    const priorAttempts = slot.recoveryAttempts ?? 0;
    // Already given up on: a person owns this slot now, and retrying would only re-notify them.
    if (priorAttempts >= MAX_RECOVERY_ATTEMPTS) {
      continue;
    }
    if (!ctx.git.saveWipAndPush(branchFor(taskId)).pushSucceeded) {
      const attempts = priorAttempts + 1;
      countRecoveryAttempt(slot.name, attempts);
      if (attempts >= MAX_RECOVERY_ATTEMPTS) {
        // The comment names the EXACT manual step, because nothing automatic will take this slot
        // back: the hold is what keeps the only copy of the work safe, and only a person clears it.
        const rescue =
          `recuperación del push agotada: rescata a mano la rama ${branchFor(taskId)} en ${slot.path}. ` +
          `Cuando la rama esté en el remoto, ejecuta \`pnpm backlog:dispatch -- --release-slot ${slot.name}\` ` +
          '(o borra `heldForRecovery` y `recoveryAttempts` de ese slot en `.backlog/.dispatch/slots.json`).';
        ctx.backlog.comment(taskId, rescue);
        ctx.notify(`${taskId}: rescate manual`, rescue);
        exhaustedRecoveries.push(taskId);
      }
      continue;
    }
    clearRecoveryHold(slot.name);
    releaseSlotFor(taskId);

    // The recovered push is NEWS, not a decision. Re-asserting `Blocked` here would drag a task a
    // person already released (to `Queued`, or to `To Do` to work it by hand) straight back out of
    // the column they moved it to. Only a task still sitting in `Blocked` gets the status write —
    // and even then it is the same status, kept so the comment lands the same way it always has.
    const status = tasksById[taskId]?.status;
    const recovered = `push recuperado: ${branchFor(taskId)} ya está en el remoto.`;
    if (status === TASK_STATUS.BLOCKED) {
      ctx.backlog.setStatus(taskId, TASK_STATUS.BLOCKED, recovered);
    } else {
      ctx.backlog.comment(taskId, recovered);
    }
    recoveredPushes.push(taskId);
  }

  // ── Step 1: sweep dead/expired locks, SAVING their work before releasing anything ──
  const releasedLocks: string[] = [];
  const heldForRecovery: string[] = [];
  const aliveLocksByTaskId = new Map<string, DispatchLock>();
  for (const lock of ctx.fs.readLocks()) {
    if (isLockAlive(lock, ctx.now, ctx.ttlMs, ctx.isPidAlive)) {
      aliveLocksByTaskId.set(lock.taskId, lock);
      continue;
    }

    // An EXPIRED heartbeat whose worker is still running is a hung worker, not a dead one: kill it
    // first, or the sweep releases the slot out from under a process that keeps writing to it.
    const workerPid = lock.workerPid ?? lock.pid;
    if (ctx.isPidAlive(workerPid)) {
      ctx.killProcess(workerPid);
    }

    // Save BEFORE releasing (design.md decision (k)): the slot is the only copy of this work.
    const { pushSucceeded } = ctx.git.saveWipAndPush(lock.branch);
    ctx.fs.removeLock(lock.taskId);
    if (pushSucceeded) {
      releaseSlotFor(lock.taskId);
    } else {
      holdForRecovery(lock.taskId);
      heldForRecovery.push(lock.taskId);
    }
    ctx.backlog.setStatus(lock.taskId, TASK_STATUS.BLOCKED, deadWorkerComment(lock, pushSucceeded));
    transitions.push(`${lock.taskId} -> ${TASK_STATUS.BLOCKED}`);
    if (tasksById[lock.taskId]) {
      tasksById[lock.taskId] = { ...tasksById[lock.taskId], status: TASK_STATUS.BLOCKED };
    }
    releasedLocks.push(lock.taskId);
  }

  // ── Step 2: release orphan slots (occupied, but no lock survived step 1) ──
  const releasedOrphanSlots: string[] = [];
  for (const slot of slots) {
    // A `heldForRecovery` slot LOOKS orphaned (its lock is gone) but holds the only copy of work
    // that never reached the remote. Releasing it here would hand it to the next task, whose
    // `reset --hard` deletes that work.
    if (slot.taskId !== null && !slot.heldForRecovery && !aliveLocksByTaskId.has(slot.taskId)) {
      releasedOrphanSlots.push(slot.taskId);
      releaseSlotFor(slot.taskId);
    }
  }

  // ── Step 3: merged PR -> Done ──
  // A task with an ALIVE lock is a live attempt, and this step is not its judge: a retry runs on the
  // same branch, so the PREVIOUS attempt's merged PR would declare the task Done mid-run — and step
  // 4 then reads `Done` as "not cancelled" and leaves the worker running against a closed task. Its
  // own close decides; the next pass sees the task once the lock is gone.
  // A partial board needs no guard here: this step iterates the tasks it READ, and each decision
  // rests on that task's own status plus its own PR — never on another task's absence.
  const movedToDone: string[] = [];
  for (const task of ctx.tasks) {
    if (aliveLocksByTaskId.has(task.id)) {
      continue;
    }
    if (task.status === TASK_STATUS.IN_PROGRESS && gh.isPrMerged(branchFor(task.id))) {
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
    // Cancellation is an EXPLICIT human act: moving the task to `Blocked` or back to `To Do`, or
    // deleting it outright. Anything else — `Done` written by the merged-PR step above, a `Queued`
    // this pass has not dispatched yet, an `Unknown` the parser could not read — is not a request
    // to kill, and treating "not In Progress" as one killed healthy workers on a parse failure.
    // An ABSENT task is a deletion only on a board that was read in full — see `boardComplete`.
    const cancelled = task
      ? task.status === TASK_STATUS.BLOCKED || task.status === TASK_STATUS.TO_DO
      : ctx.boardComplete;
    if (!cancelled) {
      continue;
    }
    const { pushSucceeded } = ctx.git.saveWipAndPush(lock.branch);
    if (!pushSucceeded) {
      // Leave the worker running and the slot held: the next pass retries the push (design.md
      // decision (k) — never kill/release before the work is safely saved).
      continue;
    }
    ctx.killProcess(lock.workerPid ?? lock.pid);
    ctx.fs.removeLock(taskId);
    releaseSlotFor(taskId);
    cancelledWorkers.push(taskId);
  }

  // ── Step 5: recompute every parent ──
  const recomputedParents: RecomputedParent[] = [];
  // Skipped WHOLE on a partial board: a derivation over an incomplete child set is not a smaller
  // answer, it is a wrong one (two children read `Done`, the third dropped and still running →
  // the parent moves to `Done`). The next pass, with a readable board, derives it correctly.
  const parentIds = ctx.boardComplete
    ? Array.from(new Set(ctx.tasks.filter((task) => task.parentId).map((task) => task.parentId as string))).sort()
    : [];
  if (!ctx.boardComplete) {
    console.warn('maintenance.ts: the board came back incomplete; skipping parent derivation and absence-based cancellation.');
  }
  for (const parentId of parentIds) {
    const recomputed = recomputeParent({ parentId, tasksById, gh, backlog: ctx.backlog });
    if (recomputed) {
      recomputedParents.push(recomputed);
      transitions.push(`${parentId} -> ${recomputed.to}`);
      tasksById[parentId] = { ...tasksById[parentId], status: recomputed.to };
    }
  }

  // ── Step 6: commit pending .backlog/** changes ──
  let committedBoard = false;
  if (ctx.git.hasPendingBacklogChanges()) {
    try {
      ctx.git.commitBacklogChanges(buildBoardCommitMessage(transitions));
      committedBoard = true;
    } catch (error) {
      // A rejected or conflicted board commit is a bookkeeping problem, not a reason to abandon the
      // sweep that already released slots and saved work: the next pass retries it.
      console.error('maintenance.ts: the board commit failed; continuing the pass:', error);
    }
  }

  // One write for the whole pass, replaying this pass's own transforms onto the registry as it is
  // NOW rather than onto the snapshot read at the start.
  const finalRegistry = ctx.fs.updateSlots((current) => ({
    slots: pendingTransforms.reduce((entries, transform) => transform(entries), current.slots),
  }));

  return {
    releasedLocks,
    releasedOrphanSlots,
    movedToDone,
    cancelledWorkers,
    recomputedParents,
    committedBoard,
    recoveredPushes,
    heldForRecovery,
    exhaustedRecoveries,
    slots: finalRegistry,
  };
}
