/**
 * guards.ts — the six dispatch guards over a selected `Queued` task.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Six dispatch guards over the selected
 * task", "Lane capacity caps" — and `specs/headless-harness-execution/spec.md` — "Security paths
 * never dispatch to the local lane" (the pre-launch half; the close-time re-check against the
 * real diff is `close.ts`, task 3.12, out of this module's scope).
 *
 * Pure function, no filesystem or process access: `evaluateGuards` takes the already-loaded task,
 * board (for dependency lookups) and slot registry, and returns one of three outcomes —
 * `launch`, `wait` (leave `Queued`, re-evaluate next pass), or `block` (move to `Blocked` with a
 * cause and a user-facing Spanish comment, since the board is in Spanish). The six guards run in
 * a FIXED order and the first one that fires wins — later guards are never evaluated once an
 * earlier one has decided the outcome (see the "evaluation order" tests in `guards.test.ts`).
 */
import { LANE_CAPACITY, MAX_DISPATCH_ATTEMPTS, TASK_STATUS, type Board, type SlotRegistry, type Task } from './types.js';

// ── Security path list ─────────────────────────────────────────────────────────

/**
 * Mechanical, deterministic approximation of the root `CLAUDE.md`'s "Security gate" surface list
 * (auth/authz, secrets/sensitive config) — design.md decision (j) requires this check to be a
 * path list, not a model judgment, "non-deterministic on exactly the decision that must not be".
 *
 * Matched as a case-insensitive substring against each of the task's declared `filesToTouch`.
 * Exported so `close.ts` (task 3.12) can reuse the SAME list for its close-time re-check against
 * the real diff, per that spec's "verify this mechanically both before launch and against the
 * real diff at close".
 */
export const SECURITY_PATH_PATTERNS: readonly string[] = [
  'o-auth/',
  'iam/',
  '.guard.ts',
  '@auth',
  'sops',
  '.env',
];

function declaresSecurityPath(filesToTouch: readonly string[]): boolean {
  const lowerFiles = filesToTouch.map((file) => file.toLowerCase());
  return SECURITY_PATH_PATTERNS.some((pattern) => {
    const lowerPattern = pattern.toLowerCase();
    return lowerFiles.some((file) => file.includes(lowerPattern));
  });
}

// ── Result type ────────────────────────────────────────────────────────────────

export const GUARD_BLOCK_REASON = {
  MISSING_TRIAGE: 'missing-triage',
  COMPLEX_ON_LOCAL: 'complex-on-local',
  UNKNOWN_DEPENDENCY: 'unknown-dependency',
  SECURITY_PATH_ON_LOCAL: 'security-path-on-local',
  ATTEMPTS_EXHAUSTED: 'attempts-exhausted',
} as const;

export type GuardBlockReason = (typeof GUARD_BLOCK_REASON)[keyof typeof GUARD_BLOCK_REASON];

export const GUARD_WAIT_REASON = {
  DEPENDENCY_NOT_DONE: 'dependency-not-done',
  NO_FREE_SLOT: 'no-free-slot',
} as const;

export type GuardWaitReason = (typeof GUARD_WAIT_REASON)[keyof typeof GUARD_WAIT_REASON];

export type GuardResult =
  | { kind: 'block'; reason: GuardBlockReason; comment: string }
  | { kind: 'wait'; reason: GuardWaitReason }
  | { kind: 'launch' };

const block = (reason: GuardBlockReason, comment: string): GuardResult => ({
  kind: 'block',
  reason,
  comment,
});

const wait = (reason: GuardWaitReason): GuardResult => ({ kind: 'wait', reason });

// ── Guards ──────────────────────────────────────────────────────────────────────

const MISSING_TRIAGE_COMMENT =
  'Bloqueado: sin triage completo (falta tier, lane o path).';

/** Guard 1: `tier`/`lane`/`path` triage must all be present. */
function checkTriage(task: Task): GuardResult | null {
  if (!task.tier || !task.lane || !task.path) {
    return block(GUARD_BLOCK_REASON.MISSING_TRIAGE, MISSING_TRIAGE_COMMENT);
  }
  return null;
}

/** Guard 2: Complex never dispatches to the local lane. */
function checkComplexOnLocal(task: Task): GuardResult | null {
  if (task.tier === 'complex' && task.lane === 'local') {
    return block(
      GUARD_BLOCK_REASON.COMPLEX_ON_LOCAL,
      'Bloqueado: tier:complex requiere lane:frontier, no puede ejecutarse en local.',
    );
  }
  return null;
}

/**
 * Guard 3: every declared dependency must resolve on the board AND be `Done`. An id the board
 * cannot resolve is a hard block ("dependencia desconocida") — it can never become Done on its
 * own, so waiting for the next pass would loop forever. A resolvable-but-unfinished dependency is
 * a wait: the next reconciler pass re-evaluates once it finishes.
 */
function checkDependencies(task: Task, board: Board): GuardResult | null {
  for (const dependencyId of task.dependsOn) {
    const dependency = board.tasksById[dependencyId];
    if (!dependency) {
      return block(
        GUARD_BLOCK_REASON.UNKNOWN_DEPENDENCY,
        `Bloqueado: dependencia desconocida (${dependencyId} no existe en el tablero).`,
      );
    }
    if (dependency.status !== TASK_STATUS.DONE) {
      return wait(GUARD_WAIT_REASON.DEPENDENCY_NOT_DONE);
    }
  }
  return null;
}

/** Guard 4: a local-lane task may not declare a file under a security path. */
function checkSecurityPathOnLocal(task: Task): GuardResult | null {
  if (task.lane === 'local' && declaresSecurityPath(task.filesToTouch)) {
    return block(
      GUARD_BLOCK_REASON.SECURITY_PATH_ON_LOCAL,
      'Bloqueado: la tarea declara un fichero bajo una ruta de seguridad; no puede ir a lane:local.',
    );
  }
  return null;
}

/** Guard 5: dispatch attempts are capped at `MAX_DISPATCH_ATTEMPTS` (3). */
function checkAttemptsExhausted(task: Task): GuardResult | null {
  if (task.attempts >= MAX_DISPATCH_ATTEMPTS) {
    return block(
      GUARD_BLOCK_REASON.ATTEMPTS_EXHAUSTED,
      `Bloqueado: se agotaron los ${MAX_DISPATCH_ATTEMPTS} intentos de dispatch.`,
    );
  }
  return null;
}

/** Guard 6: a free slot must exist for the task's lane, respecting `LANE_CAPACITY`. */
function checkFreeSlot(task: Task, slots: SlotRegistry): GuardResult | null {
  const lane = task.lane;
  if (!lane) {
    // Unreachable in practice: guard 1 already blocks a missing lane. Guarded here only so this
    // function's own type stays sound without a non-null assertion.
    return block(GUARD_BLOCK_REASON.MISSING_TRIAGE, MISSING_TRIAGE_COMMENT);
  }

  const busyCount = slots.slots.filter((slot) => slot.lane === lane && slot.taskId !== null).length;
  if (busyCount >= LANE_CAPACITY[lane]) {
    return wait(GUARD_WAIT_REASON.NO_FREE_SLOT);
  }
  return null;
}

// ── Entry point ───────────────────────────────────────────────────────────────

/**
 * Evaluates the six dispatch guards, in the fixed order the spec defines. Each guard returns
 * `null` to fall through to the next one, or a terminal `GuardResult` that short-circuits the
 * rest. Reaching the end with every guard falling through means the task is clear to launch.
 */
export function evaluateGuards(task: Task, board: Board, slots: SlotRegistry): GuardResult {
  return (
    checkTriage(task) ??
    checkComplexOnLocal(task) ??
    checkDependencies(task, board) ??
    checkSecurityPathOnLocal(task) ??
    checkAttemptsExhausted(task) ??
    checkFreeSlot(task, slots) ?? { kind: 'launch' }
  );
}
