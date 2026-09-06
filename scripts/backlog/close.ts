/**
 * close.ts — the dispatch close: mechanical scope check per lane, the happy-path planner, and the
 * runner-driven executor that saves work before ever releasing a slot.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Dispatch close ordering", "Failure path
 * preserves work before blocking", "Retry reuses the same branch and prior context"; and
 * `specs/headless-harness-execution/spec.md` — "Security paths never dispatch to the local lane"
 * (the close-time re-check against the real diff, design.md decision (j): checked once before
 * launch against DECLARED files in `guards.ts`, and again here against the REAL diff).
 *
 * Two layers, deliberately separate (design.md — Component design, `close` row):
 *
 *   - `planClose(input)` is a PURE function: given a fully-known outcome (success, or a failure
 *     with its real push result already known), it returns the ordered steps to take. No side
 *     effects, no filesystem, no process — this is what `close.test.ts` asserts orderings against
 *     directly.
 *   - `executeClose(plan, runners, context)` WALKS a plan, invoking the caller's injected runners.
 *     When a mechanical step (scope-check/format-lint-test/reviewer/ac-check/open-pr) reports
 *     failure — or when the given plan starts directly at `save-work` (a session-level failure:
 *     needs-guidance, timeout, budget exhaustion, crash — the worker never got to run any
 *     mechanical step at all) — it diverts: calls the `saveWork` runner for the REAL push result,
 *     then calls `planClose` again internally (single source of truth for the block-vs-keep-slot
 *     decision and the terminal-attempt flag) to resolve the tail, and executes that tail through
 *     the matching runners. This is why the WIP commit always precedes the slot release in the
 *     recorded call order, never the reverse (design.md decision (k)).
 */
import { LANE, MAX_DISPATCH_ATTEMPTS, type Lane } from './types.js';
import { SECURITY_PATH_PATTERNS } from './guards.js';

// ── Mechanical scope check (design.md decision (i)) ────────────────────────────

/**
 * Forbidden for the frontier lane's close-time re-check. A frontier orchestrator legitimately
 * discovers files a task could not predict (design.md decision (i)), so — unlike the local
 * lane — it is NOT checked against a declared-files allowlist, only against this list of paths no
 * dispatched task may ever touch, security paths included plus the dispatcher's own machinery.
 */
export const FORBIDDEN_PATHS: readonly string[] = [
  '.backlog/',
  'packages/cli/',
  '.claude/settings.json',
  '.husky/',
  'scripts/backlog/lanes/',
];

export interface CheckScopeInput {
  lane: Lane;
  changedFiles: readonly string[];
  declaredFiles: readonly string[];
}

export interface ScopeCheckResult {
  ok: boolean;
  violatingFiles: string[];
}

function matchesAnyPattern(file: string, patterns: readonly string[]): boolean {
  const lowerFile = file.toLowerCase();
  return patterns.some((pattern) => lowerFile.includes(pattern.toLowerCase()));
}

/**
 * Local: every changed file must have been declared before launch AND none may match a security
 * path (the close-time half of the double check — the pre-launch half is `guards.ts`'s
 * `checkSecurityPathOnLocal`, over DECLARED files only). `.backlog/**` is excluded entirely: slots
 * never touch their own backlog copy (design.md decision (l)), so a stray change there is not a
 * scope violation to report.
 *
 * Frontier: no allowlist (see `FORBIDDEN_PATHS`'s doc comment) — only the forbidden-paths list.
 */
export function checkScope(input: CheckScopeInput): ScopeCheckResult {
  const relevantChangedFiles = input.changedFiles.filter((file) => !file.startsWith('.backlog/'));

  if (input.lane === LANE.LOCAL) {
    const undeclared = relevantChangedFiles.filter((file) => !input.declaredFiles.includes(file));
    const securityViolations = relevantChangedFiles.filter((file) => matchesAnyPattern(file, SECURITY_PATH_PATTERNS));
    const violatingFiles = Array.from(new Set([...undeclared, ...securityViolations]));
    return { ok: violatingFiles.length === 0, violatingFiles };
  }

  const violatingFiles = relevantChangedFiles.filter((file) => matchesAnyPattern(file, FORBIDDEN_PATHS));
  return { ok: violatingFiles.length === 0, violatingFiles };
}

// ── Close plan (discriminated union of steps) ─────────────────────────────────

export interface BlockDetails {
  reason: string;
  question?: string;
  branch: string;
  compareUrl?: string;
  logPath: string;
  whatToDo: string;
  /** The attempt number a retry would run as (current attempt + 1). */
  attempt: number;
  /** True once the attempt that just failed reached `MAX_DISPATCH_ATTEMPTS` — no further retry. */
  terminal: boolean;
}

export type CloseStep =
  | { kind: 'scope-check' }
  | { kind: 'format-lint-test' }
  | { kind: 'reviewer' }
  | { kind: 'ac-check' }
  | { kind: 'open-pr' }
  | { kind: 'release-slot' }
  | { kind: 'recompute-parent' }
  | { kind: 'drain' }
  | { kind: 'save-work' }
  | { kind: 'block'; details: BlockDetails }
  | { kind: 'block-keep-slot'; details: BlockDetails };

export type ClosePlan = CloseStep[];

const WHAT_TO_DO_RETRY =
  'Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.';
const WHAT_TO_DO_TERMINAL =
  'Se agotaron los 3 intentos de dispatch; revisa el fallo manualmente, no se reintentará solo.';

interface BuildBlockDetailsInput {
  reason: string;
  question?: string;
  branch: string;
  compareUrl?: string;
  logPath: string;
  /** The attempt that just ran and failed. */
  attempt: number;
}

function buildBlockDetails(input: BuildBlockDetailsInput): BlockDetails {
  const terminal = input.attempt >= MAX_DISPATCH_ATTEMPTS;
  return {
    reason: input.reason,
    question: input.question,
    branch: input.branch,
    compareUrl: input.compareUrl,
    logPath: input.logPath,
    whatToDo: terminal ? WHAT_TO_DO_TERMINAL : WHAT_TO_DO_RETRY,
    attempt: input.attempt + 1,
    terminal,
  };
}

export interface PlanCloseSuccessInput {
  outcome: 'success';
  lane: Lane;
}

export interface PlanCloseFailureInput {
  outcome: 'failure';
  lane: Lane;
  reason: string;
  question?: string;
  branch: string;
  compareUrl?: string;
  logPath: string;
  /** The attempt that just ran and failed. */
  attempt: number;
  /** Already known: `saveWork`'s WIP commit-and-push already ran by the time this is called. */
  pushSucceeded: boolean;
}

export type PlanCloseInput = PlanCloseSuccessInput | PlanCloseFailureInput;

/**
 * Pure planner. Success returns the happy-path order (spec: "Dispatch close ordering") —
 * `reviewer` inserted only for the local lane, `ac-check` always present, matching the design.md
 * close diagram (`SR -- accepted --> AC` for local, `RV -- frontier --> AC` directly). Failure
 * always starts at `save-work` (spec: "Failure path preserves work before blocking"): a successful
 * push is followed by `block` then `release-slot` (save always precedes release); a failed push
 * stops at `block-keep-slot` with no release step at all, so the reconciler retries the push
 * instead of reusing a worktree holding the only copy (design.md decision (k)).
 */
export function planClose(input: PlanCloseInput): ClosePlan {
  if (input.outcome === 'success') {
    const steps: ClosePlan = [{ kind: 'scope-check' }, { kind: 'format-lint-test' }];
    if (input.lane === LANE.LOCAL) {
      steps.push({ kind: 'reviewer' });
    }
    steps.push(
      { kind: 'ac-check' },
      { kind: 'open-pr' },
      { kind: 'release-slot' },
      { kind: 'recompute-parent' },
      { kind: 'drain' },
    );
    return steps;
  }

  const details = buildBlockDetails(input);
  if (!input.pushSucceeded) {
    return [{ kind: 'save-work' }, { kind: 'block-keep-slot', details }];
  }
  return [{ kind: 'save-work' }, { kind: 'block', details }, { kind: 'release-slot' }];
}

// ── executeClose: runner-driven walk, injectable so tests never touch git/gh/pnpm ─────

export interface MechanicalStepResult {
  ok: boolean;
  reason?: string;
  question?: string;
}

export interface OpenPrResult extends MechanicalStepResult {
  compareUrl?: string;
}

export interface SaveWorkResult {
  pushSucceeded: boolean;
}

export interface CloseRunners {
  scopeCheck: () => MechanicalStepResult;
  formatLintTest: () => MechanicalStepResult;
  reviewer: () => MechanicalStepResult;
  acCheck: () => MechanicalStepResult;
  openPr: () => OpenPrResult;
  releaseSlot: () => void;
  recomputeParent: () => void;
  drain: () => void;
  saveWork: () => SaveWorkResult;
  block: (details: BlockDetails) => void;
  blockKeepSlot: (details: BlockDetails) => void;
}

export interface ExecuteCloseContext {
  lane: Lane;
  /** The attempt currently running (1-based). */
  attempt: number;
  branch: string;
  logPath: string;
}

/** Reads the failure fields already baked into a `block`/`block-keep-slot` step's details. */
function peekFailureContext(
  step: CloseStep | undefined,
): { reason: string; question?: string; compareUrl?: string } | null {
  if (step && (step.kind === 'block' || step.kind === 'block-keep-slot')) {
    return { reason: step.details.reason, question: step.details.question, compareUrl: step.details.compareUrl };
  }
  return null;
}

/**
 * Walks `plan` in order, invoking the matching runner per step. A mechanical step's failure — or
 * a plan that starts directly at `save-work` (a session-level failure with no mechanical step
 * attempted) — diverts into the save-before-release failure sequence: `saveWork` runs for real,
 * then `block` (push ok, followed by `releaseSlot`) or `blockKeepSlot` (push failed, no release)
 * runs with freshly computed `BlockDetails`, so the recorded call order always has `saveWork`
 * before any release, never after.
 */
export function executeClose(plan: ClosePlan, runners: CloseRunners, context: ExecuteCloseContext): string[] {
  const executed: string[] = [];

  const divert = (reason: string, question: string | undefined, compareUrl: string | undefined): void => {
    const { pushSucceeded } = runners.saveWork();
    executed.push('saveWork');

    const details = buildBlockDetails({
      reason,
      question,
      compareUrl,
      branch: context.branch,
      logPath: context.logPath,
      attempt: context.attempt,
    });

    if (pushSucceeded) {
      runners.block(details);
      executed.push('block');
      runners.releaseSlot();
      executed.push('releaseSlot');
    } else {
      runners.blockKeepSlot(details);
      executed.push('blockKeepSlot');
    }
  };

  for (let index = 0; index < plan.length; index += 1) {
    const step = plan[index];
    switch (step.kind) {
      case 'scope-check': {
        const result = runners.scopeCheck();
        executed.push('scopeCheck');
        if (!result.ok) {
          divert(result.reason ?? 'scope-check-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'format-lint-test': {
        const result = runners.formatLintTest();
        executed.push('formatLintTest');
        if (!result.ok) {
          divert(result.reason ?? 'format-lint-test-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'reviewer': {
        const result = runners.reviewer();
        executed.push('reviewer');
        if (!result.ok) {
          divert(result.reason ?? 'reviewer-rejected', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'ac-check': {
        const result = runners.acCheck();
        executed.push('acCheck');
        if (!result.ok) {
          divert(result.reason ?? 'ac-check-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'open-pr': {
        const result = runners.openPr();
        executed.push('openPr');
        if (!result.ok) {
          divert(result.reason ?? 'open-pr-failed', result.question, result.compareUrl);
          return executed;
        }
        break;
      }
      case 'release-slot':
        runners.releaseSlot();
        executed.push('releaseSlot');
        break;
      case 'recompute-parent':
        runners.recomputeParent();
        executed.push('recomputeParent');
        break;
      case 'drain':
        runners.drain();
        executed.push('drain');
        break;
      case 'save-work': {
        // The plan already starts here: a session-level failure (needs-guidance, timeout, budget,
        // crash) with no mechanical step attempted. The failure's reason/question travel in the
        // block/block-keep-slot step the caller's planClose call already built right after this
        // one — peek it, then let `divert` recompute authoritative details from the REAL push
        // result (which may differ from what the caller assumed when it built this plan).
        const failureContext = peekFailureContext(plan[index + 1]);
        divert(failureContext?.reason ?? 'session-failed', failureContext?.question, failureContext?.compareUrl);
        return executed;
      }
      case 'block':
      case 'block-keep-slot':
        // Only reached if `save-work` were absent from the plan ahead of it, which `planClose`
        // never produces — `divert` always handles these two kinds itself. Nothing to do.
        break;
    }
  }
  return executed;
}
