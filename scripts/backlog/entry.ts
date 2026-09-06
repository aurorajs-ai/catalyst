/**
 * entry.ts — the reconciler's orchestration root: resolves `BACKLOG_CWD`, serializes concurrent
 * invocations with a single-flight file lock, applies the anti-loop guard to a status-change
 * trigger, selects the next `Queued` task, and wires maintenance → selection → guards → slot
 * acquisition → launch → close into one pass (`runOnce`). `dispatch.ts` is the thin executable
 * that builds the real collaborators and calls it.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Anti-loop guard on status transitions",
 * "Task selection ordering", "Reconciler operates only on the main checkout". Every collaborator
 * is injected (design.md's Component design, `entry` row: "Triggers and env, resolve
 * `BACKLOG_CWD`, single-flight file lock, orchestrate the pass") so this module unit-tests without
 * a real filesystem, git repository, or `claude` process — see `entry.test.ts`.
 */
import { executeClose, planClose, type CloseRunners } from './close.js';
import { evaluateGuards, type GuardBlockReason, type GuardWaitReason } from './guards.js';
import {
  buildLaunch,
  resolveLane,
  type FrontierLaneProfile,
  type FrontierLaneSettings,
  type LanesConfig,
  type Launch,
  type LocalLaneProfile,
  type LocalLaneSettings,
} from './launch.js';
import { runMaintenance, type MaintenanceContext, type MaintenanceResult } from './maintenance.js';
import { classifyStreamOutcome, STREAM_OUTCOME } from './render.js';
import { acquireSlot, prepareSlot } from './slots.js';
import { TASK_STATUS, type Board, type DispatchLock, type Lane, type SlotRegistry, type Task } from './types.js';

// ── resolveContext ──────────────────────────────────────────────────────────────

export interface ResolvedContext {
  mainCheckoutPath: string;
}

/**
 * Resolves the main checkout path the reconciler must read and write backlog state in — never a
 * worktree slot's own copy (spec: "Reconciler operates only on the main checkout"). An explicit
 * `BACKLOG_CWD` in `env` wins outright (same override Backlog.md's own CLI honors — see
 * `backlog init --help`'s "in the current directory (or BACKLOG_CWD when set)"), letting a
 * manual/CI run point the whole reconciler at an isolated project without ever calling
 * `findRepoRoot`; otherwise `findRepoRoot(cwd)` resolves it (the production path: every real
 * trigger already runs from the main checkout, with no `BACKLOG_CWD` override set). Both
 * `findRepoRoot` and `cwd` are injected so this is testable without walking a real directory tree.
 */
export function resolveContext(input: {
  cwd: string;
  env: { BACKLOG_CWD?: string };
  findRepoRoot: (startDir: string) => string;
}): ResolvedContext {
  if (input.env.BACKLOG_CWD) {
    return { mainCheckoutPath: input.env.BACKLOG_CWD };
  }
  return { mainCheckoutPath: input.findRepoRoot(input.cwd) };
}

// ── Single-flight file lock ─────────────────────────────────────────────────────

export interface SingleFlightFs {
  readLockPid(): number | null;
  writeLockPid(pid: number): void;
  removeLock(): void;
}

export type SingleFlightResult = { kind: 'acquired' } | { kind: 'already-running'; pid: number };

/**
 * Refuses a concurrent second reconciler invocation: if the recorded PID is still alive, this
 * process backs off. A stale lock (dead PID — a prior run that crashed without cleaning up) is
 * replaced rather than treated as a live invocation.
 */
export function acquireSingleFlight(
  fs: SingleFlightFs,
  currentPid: number,
  isPidAlive: (pid: number) => boolean,
): SingleFlightResult {
  const existing = fs.readLockPid();
  if (existing !== null && isPidAlive(existing)) {
    return { kind: 'already-running', pid: existing };
  }
  fs.writeLockPid(currentPid);
  return { kind: 'acquired' };
}

export function releaseSingleFlight(fs: SingleFlightFs): void {
  fs.removeLock();
}

// ── Anti-loop guard on the status-change trigger ───────────────────────────────

export interface DispatchTriggerEnv {
  NEW_STATUS?: string;
  OLD_STATUS?: string;
  BACKLOG_DISPATCH_ACTIVE?: string;
}

/**
 * Implements the anti-loop guard: a status-change trigger only warrants task selection when the
 * new status is `Queued`, the old status was not already `Queued`, and this is not a worker's own
 * write (`BACKLOG_DISPATCH_ACTIVE` set — the per-task lock is the second barrier, held elsewhere).
 *
 * `NEW_STATUS` absent means this invocation did not come from `onStatusChange` at all — the
 * launchd timer or a `gh`-poll trigger, neither of which carries a status transition to guard
 * against — so this returns `true`: there is nothing here that could re-trigger a loop, and the
 * timer's whole purpose is recovering a `Queued` task a missed callback never dispatched.
 */
export function shouldDispatchFromCallback(env: DispatchTriggerEnv): boolean {
  if (env.NEW_STATUS === undefined) {
    return true;
  }
  if (env.BACKLOG_DISPATCH_ACTIVE) {
    return false;
  }
  return env.NEW_STATUS === TASK_STATUS.QUEUED && env.OLD_STATUS !== TASK_STATUS.QUEUED;
}

// ── Task selection: priority, then age ─────────────────────────────────────────

/**
 * Selects the next task to dispatch from the `Queued` set: highest `priority` first, earliest
 * `queuedAt` breaking a tie (spec: "Task selection ordering"). Never mutates the input.
 */
export function selectNextTask(queued: readonly Task[]): Task | null {
  if (queued.length === 0) {
    return null;
  }
  return [...queued].sort((a, b) => b.priority - a.priority || a.queuedAt - b.queuedAt)[0];
}

// ── runOnce: the whole pass, one collaborator per phase ────────────────────────

export interface RunOnceContext {
  /** Resolved by the caller from `shouldDispatchFromCallback(env)` before calling `runOnce`. */
  shouldSelect: boolean;
  maintenance: MaintenanceContext;
  /** Every task on the board, re-read AFTER maintenance's writes. */
  tasks: Task[];
  slots: SlotRegistry;
  writeSlots: (registry: SlotRegistry) => void;
  mainCheckoutPath: string;
  currentPid: number;
  attempt: (task: Task) => number;
  /** Sets the task `Blocked` with the guard's comment, and notifies. */
  onBlock: (task: Task, guardResult: { reason: GuardBlockReason; comment: string }) => void;
  remoteBranches: string[];
  parentBranchOf: (parentId: string) => string | null;
  runGit: (args: string[], cwd: string) => void;
  writeLock: (lock: DispatchLock) => void;
  setInProgress: (taskId: string) => void;
  resetInjectorCache: (slotDir: string) => void;
  buildPrompt: (task: Task, attempt: number) => string;
  workerSystemPromptPath: string;
  laneConfig: LanesConfig;
  loadLocalSettings: () => LocalLaneSettings;
  loadFrontierSettings: () => FrontierLaneSettings;
  spawnWorker: (launch: Launch) => { lines: string[] };
  logPathFor: (taskId: string, attempt: number) => string;
  buildCloseRunners: (task: Task, attempt: number, branch: string) => CloseRunners;
}

export type RunOnceOutcome =
  | { kind: 'skipped-by-guard' }
  | { kind: 'no-queued-task' }
  | { kind: 'blocked'; reason: GuardBlockReason }
  | { kind: 'waiting'; reason: GuardWaitReason }
  | { kind: 'dispatched'; taskId: string; closeExecuted: string[] };

export interface RunOnceResult {
  maintenance: MaintenanceResult;
  outcome: RunOnceOutcome;
}

/**
 * Runs one full reconciler pass. Maintenance always runs first, unconditionally (spec:
 * "Maintenance pass precedes task selection"); everything after that is skipped when
 * `ctx.shouldSelect` is false (the anti-loop guard already decided this status-change trigger
 * carries no genuine work). Otherwise: select → guard → acquire a slot → prepare the branch →
 * write the lock → mark `In Progress` → reset the per-attempt injector cache → build and spawn the
 * launch → classify the stream → close. Every step's collaborator is injected, so the recorded
 * call order in `entry.test.ts` IS this function's contract.
 */
export function runOnce(ctx: RunOnceContext): RunOnceResult {
  const maintenanceResult = runMaintenance(ctx.maintenance);

  if (!ctx.shouldSelect) {
    return { maintenance: maintenanceResult, outcome: { kind: 'skipped-by-guard' } };
  }

  const board: Board = { tasksById: Object.fromEntries(ctx.tasks.map((task) => [task.id, task])) };
  const queued = ctx.tasks.filter((task) => task.status === TASK_STATUS.QUEUED);
  const selected = selectNextTask(queued);
  if (!selected) {
    return { maintenance: maintenanceResult, outcome: { kind: 'no-queued-task' } };
  }

  const guardResult = evaluateGuards(selected, board, ctx.slots);
  if (guardResult.kind === 'block') {
    ctx.onBlock(selected, guardResult);
    return { maintenance: maintenanceResult, outcome: { kind: 'blocked', reason: guardResult.reason } };
  }
  if (guardResult.kind === 'wait') {
    return { maintenance: maintenanceResult, outcome: { kind: 'waiting', reason: guardResult.reason } };
  }

  // guardResult.kind === 'launch': tier/lane/path are present (guard 1 already confirmed it).
  const lane = selected.lane as Lane;
  const acquireResult = acquireSlot(lane, selected.id, ctx.slots);
  if (acquireResult.kind !== 'acquired') {
    // Guard 6 already checked capacity against the SAME registry, so this is unreachable in
    // practice; kept as a defensive requeue rather than a thrown error.
    return { maintenance: maintenanceResult, outcome: { kind: 'waiting', reason: 'no-free-slot' } };
  }
  const slot = acquireResult.slot;

  const attempt = ctx.attempt(selected);
  const prepared = prepareSlot({
    slotPath: slot.path,
    taskId: selected.id,
    parentBranch: selected.parentId ? ctx.parentBranchOf(selected.parentId) : null,
    remoteBranches: ctx.remoteBranches,
    runGit: ctx.runGit,
  });

  const nowIso = new Date().toISOString();
  ctx.writeLock({
    taskId: selected.id,
    slot: slot.name,
    pid: ctx.currentPid,
    startedAt: nowIso,
    heartbeatAt: nowIso,
    lane,
    attempt,
    branch: prepared.ref,
  });
  ctx.setInProgress(selected.id);
  ctx.resetInjectorCache(slot.path);

  const resolved = resolveLane(selected);
  const prompt = ctx.buildPrompt(selected, attempt);
  const launch =
    resolved.kind === 'local'
      ? buildLaunch({
          task: selected,
          lane: 'local',
          slot,
          attempt,
          prompt,
          laneProfile: ctx.laneConfig.lanes.local as LocalLaneProfile,
          settings: ctx.loadLocalSettings(),
          mainCheckoutPath: ctx.mainCheckoutPath,
          workerSystemPromptPath: ctx.workerSystemPromptPath,
        })
      : resolved.kind === 'frontier'
        ? buildLaunch({
            task: selected,
            lane: 'frontier',
            slot,
            attempt,
            prompt,
            laneProfile: ctx.laneConfig.lanes.frontier as FrontierLaneProfile,
            settings: ctx.loadFrontierSettings(),
            mainCheckoutPath: ctx.mainCheckoutPath,
            model: resolved.model,
          })
        : null;

  if (!launch) {
    // Unreachable: guards.ts's checkTriage/checkComplexOnLocal already guarantee resolveLane
    // cannot refuse a task that just passed evaluateGuards.
    throw new Error(`entry.ts: resolveLane refused a task that already passed evaluateGuards (${selected.id})`);
  }

  const { lines } = ctx.spawnWorker(launch);
  const streamOutcome = classifyStreamOutcome(lines);
  const logPath = ctx.logPathFor(selected.id, attempt);
  const closeRunners = ctx.buildCloseRunners(selected, attempt, prepared.ref);

  const plan =
    streamOutcome === STREAM_OUTCOME.COMPLETED
      ? planClose({ outcome: 'success', lane })
      : planClose({
          outcome: 'failure',
          lane,
          reason: streamOutcome,
          branch: prepared.ref,
          logPath,
          attempt,
          // The real push result is only known once `saveWork` actually runs — `executeClose`
          // recomputes it from the runner's real return value; this is a placeholder plan input.
          pushSucceeded: true,
        });

  const executed = executeClose(plan, closeRunners, { lane, attempt, branch: prepared.ref, logPath });

  return { maintenance: maintenanceResult, outcome: { kind: 'dispatched', taskId: selected.id, closeExecuted: executed } };
}
