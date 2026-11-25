/**
 * types.ts — shared shapes for the backlog dispatcher (`scripts/backlog/`).
 *
 * Pure type/const definitions only, no runtime logic — every dispatcher module (`guards.ts`,
 * `parent.ts`, `slots.ts`, and later `launch.ts`/`close.ts`/`maintenance.ts`/`entry.ts`) imports
 * from here so the on-disk shapes (task labels, `slots.json`, `locks/<TASK_ID>.json`) have exactly
 * one source of truth. See `openspec/changes/add-backlog-task-dispatch/design.md` — Component
 * design, and `specs/backlog-task-lifecycle/spec.md` — Task label taxonomy and required fields /
 * Five-state lifecycle.
 */

// ── Task status (five states, no "Review") ────────────────────────────────────

export const TASK_STATUS = {
  TO_DO: 'To Do',
  QUEUED: 'Queued',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
  BLOCKED: 'Blocked',
  /**
   * Not a board column: what the PARSER reports when `task view --plain` carries no status line, or
   * one this dispatcher does not recognise. It exists so an unreadable status can never be mistaken
   * for a real one — `To Do` is a cancellation trigger for the maintenance sweep, so defaulting to
   * it turned a parse failure into a killed worker. Every consumer treats it as "do nothing"; the
   * dispatcher never WRITES it.
   */
  UNKNOWN: 'Unknown',
} as const;

export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS];

/** The five real board columns — everything `.backlog/config.yml`'s `statuses` lists. */
export const BOARD_STATUSES: readonly TaskStatus[] = [
  TASK_STATUS.TO_DO,
  TASK_STATUS.QUEUED,
  TASK_STATUS.IN_PROGRESS,
  TASK_STATUS.BLOCKED,
  TASK_STATUS.DONE,
];

// ── Task label taxonomy ────────────────────────────────────────────────────────

export const TIER = {
  MINOR: 'minor',
  MEDIUM: 'medium',
  COMPLEX: 'complex',
} as const;

export type Tier = (typeof TIER)[keyof typeof TIER];

export const LANE = {
  LOCAL: 'local',
  FRONTIER: 'frontier',
} as const;

export type Lane = (typeof LANE)[keyof typeof LANE];

export const EXECUTION_PATH = {
  DIRECT: 'direct',
  SDD: 'sdd',
} as const;

export type ExecutionPath = (typeof EXECUTION_PATH)[keyof typeof EXECUTION_PATH];

/**
 * Whether a task may run under a dispatched worker with no person present (`headless`) or must be
 * worked in a session with a person (`supervised`). Declared, never inferred — see
 * `specs/backlog-task-lifecycle/spec.md` — "Task label taxonomy and required fields": a task with
 * no `mode` label has an incomplete triage, it does not default to either value.
 */
export const MODE = {
  HEADLESS: 'headless',
  SUPERVISED: 'supervised',
} as const;

export type Mode = (typeof MODE)[keyof typeof MODE];

/**
 * The label that identifies the one board task mirroring the dependency graph view
 * (`backlog-dependency-graph` capability, `graph.ts`). Found by this label, never by a fixed task
 * id, because the same tooling ships to scaffolded applications whose boards number their tasks
 * differently (design.md decision 2).
 */
export const GRAPH_HOLDER_LABEL = 'board:graph';

/**
 * The two dispatch caps `lanes.json` declares: one concurrency cap per lane (`maxParallel`,
 * design.md — Component design, Slot pool) and the attempt ceiling (`attempts`, design.md decision
 * (k)). Threaded into the guards, the slot acquisition and the close rather than compiled in as
 * constants — otherwise editing `lanes.json` changes nothing and the file lies to its reader.
 */
export interface DispatchLimits {
  capacity: Readonly<Record<Lane, number>>;
  maxAttempts: number;
}

/** The fallback for a caller with no config in hand — the values `lanes.json` ships with. */
export const DEFAULT_DISPATCH_LIMITS: DispatchLimits = {
  capacity: { [LANE.LOCAL]: 1, [LANE.FRONTIER]: 2 },
  maxAttempts: 3,
};

// ── Task (a backlog board item, as read by the dispatcher) ────────────────────

export interface Task {
  id: string;
  status: TaskStatus;
  /**
   * The task's heading title as it read at LAUNCH, or absent when the view carried no heading. Part
   * of the contract the close verifies: it names the PR, and a worker that rewrote it would be
   * judged against a task description it authored itself.
   */
  title?: string;
  /** Missing when the task has not been triaged yet — the first dispatch guard catches this. */
  tier?: Tier;
  lane?: Lane;
  path?: ExecutionPath;
  /** Missing has the same meaning as a missing `tier`/`lane`/`path`: an incomplete triage. */
  mode?: Mode;
  bc?: string;
  /**
   * The `Assignee:` entries (`@<id>`), empty when nobody is assigned. A list rather than one value so
   * queue admission can name "two assignees" as its own cause; `task-view.ts`'s `ownerOf` collapses
   * it to the single owner or `null`.
   */
  assignees: string[];
  /**
   * Whether this task carries the `board:graph` label — the graph-holder task
   * (`backlog-dependency-graph` capability). Never listed by `graph.ts`'s renderer, whatever its
   * own dependency state. Defaults to `false`: every fixture and every board read that predates
   * this field is an ordinary task, not a holder.
   */
  isGraphHolder?: boolean;
  filesToTouch: string[];
  /**
   * The `Test command:` line as it read at LAUNCH time, or `null` when the task declared none.
   * Snapshotted onto the task for the same reason `filesToTouch` is: the close must verify the
   * attempt against the contract the task carried when it was dispatched, not against whatever the
   * worker (or anyone else) left on the board while it ran.
   */
  testCommand: string | null;
  /**
   * The acceptance-criteria and Definition-of-Done TEXTS as they read at LAUNCH, in board order and
   * without their checked state. The close re-reads the board for the checked state — the worker
   * ticks items while it works — but compares the texts against these: the worker holds a
   * `backlog task edit` grant on its own task all run, and a criterion it rewrote to something it
   * could meet is a gate it authored itself.
   */
  acceptanceCriteria: string[];
  definitionOfDone: string[];
  /** Ids of tasks this one depends on (`--depends-on`); may reference an id absent from the board. */
  dependsOn: string[];
  attempts: number;
  parentId?: string;
  priority: number;
  /**
   * Epoch ms of the task's CREATION (`Created:` in `task view --plain`) — the available proxy for
   * queue age, since the CLI records no "entered Queued" timestamp. It is the tie-breaker after
   * priority, so a task re-queued after a block keeps its original place in the line.
   */
  createdAt: number;
  /**
   * Epoch ms of the task's LAST EDIT (`Updated:` in `task view --plain`) — what the maintenance
   * sweep's orphan-`In Progress` check (`maintenance.ts`, T-8 point 10) ages against. It is the
   * ONLY signal that tells an orphan (a task set to `In Progress` by hand, then abandoned) apart
   * from a live interactive session: both leave no lock, no slot and no attempt directory behind,
   * but a live session refreshes this field every time it writes notes or a plan, while an
   * abandoned one does not. Falls back to `createdAt` when the view carried no `Updated:` line
   * (T-8 defect 4) — a task never edited since creation has no timestamp more recent than its own
   * creation to report, and `0` there would read as INFINITELY old to the orphan age check above,
   * blocking a fresh, correctly-triaged task on its very first pass.
   */
  updatedAt: number;
}

/** The subset of board state the dispatcher needs to resolve dependencies. */
export interface Board {
  tasksById: Readonly<Record<string, Task>>;
  /**
   * Whether `tasksById` is the WHOLE board — the same distinction `BoardLoad.complete` carries from
   * the read that produced it (`dispatch.ts`'s `loadBoard` drops a task whose `backlog task view`
   * threw and reports the read incomplete rather than silently proceeding as if it did not exist).
   * The parent-recomputation path (`dispatch.ts`'s `recomputeParent`, `maintenance.ts`'s step 5)
   * reads it: deriving a parent from some but not all of its children produces a confident wrong
   * answer, so that derivation is skipped entirely when the board it would read is incomplete.
   *
   * Optional, defaulting to "complete" (`true`) — every caller that predates this field (most
   * existing test fixtures, and every real board load that succeeded outright) keeps every reader's
   * prior behaviour unchanged.
   */
  complete?: boolean;
}

// ── Slot registry (`slots.json`) ───────────────────────────────────────────────

export interface SlotInfo {
  name: string;
  path: string;
  /** `null` when the slot is free; set to the occupying task's lane while held. */
  lane: Lane | null;
  taskId: string | null;
  pid: number | null;
  /** Hash of the `pnpm-lock.yaml` last installed in this slot, or `null` if never installed. */
  lockfileHash: string | null;
  /**
   * Hash of `packages/cli/pnpm-lock.yaml` last installed in this slot — `undefined` for a slot
   * registered before this field existed. Deliberately a SEPARATE field from `lockfileHash`
   * (T-50), never folded into it: the two are persisted at DIFFERENT points in the dispatch
   * sequence — `lockfileHash` right after the root's own install, `cliLockfileHash` only after the
   * CLI's install has actually succeeded, later in the same pass (after `prepareSlot`). A single
   * combined field cannot honor two different success moments; an early return between them (a
   * `branch-in-use` handback) would otherwise let one persisted write silently vouch for work the
   * other artifact never did. `undefined` differs from any real hash, so a legacy slot's first
   * acquisition re-triggers the CLI install once and self-corrects from there — the exact slots
   * that genuinely have no `packages/cli/node_modules` of their own yet.
   */
  cliLockfileHash?: string | null;
  /**
   * Set when a close or a maintenance sweep could not PUSH the work this slot holds. The slot then
   * holds the only copy of that work, so it is neither released nor reassigned until the
   * maintenance pass's push retry succeeds (design.md decision (k)).
   */
  heldForRecovery?: boolean;
  /**
   * How many maintenance passes have already retried this slot's pending push and failed. Capped by
   * `MAX_RECOVERY_ATTEMPTS`: past it the retry stops and a person is told, because a push that
   * failed three times fails for a reason no further retry addresses (no remote, a rejected
   * non-fast-forward, a broken worktree) and an unbounded retry hides that behind a quiet loop.
   */
  recoveryAttempts?: number;
}

export interface SlotRegistry {
  slots: SlotInfo[];
}

// ── Dispatch lock (`locks/<TASK_ID>.json`) ─────────────────────────────────────

export interface DispatchLock {
  taskId: string;
  slot: string;
  /** The RECONCILER's pid — what the single-flight/alive semantics probe. */
  pid: number;
  /**
   * The spawned `claude` worker's pid, written as soon as the child exists. Cancelling a task must
   * kill THIS (its whole process group), not `pid`: killing the reconciler leaves the worker
   * orphaned in the slot, still writing files nobody is watching.
   */
  workerPid?: number | null;
  /** ISO timestamps: dispatch start, and last heartbeat while the worker streams events. */
  startedAt: string;
  heartbeatAt: string;
  lane: Lane;
  attempt: number;
  branch: string;
}

// ── Board read ─────────────────────────────────────────────────────────────────

export interface BoardLoad {
  tasks: Task[];
  /**
   * Whether `tasks` is the WHOLE board. False when `backlog task list` failed outright or any single
   * `task view` was dropped — and that distinction is load-bearing, not informational. The
   * maintenance sweep infers a manual cancellation from a task's ABSENCE (a bare empty list used to
   * read as "a person deleted every task", cancelling every live worker at once), and both the
   * sweep's and the close's parent derivation refuse to run over half a board, since deriving a
   * parent from only some of its children produces a confident wrong answer.
   *
   * It lives here rather than in `dispatch.ts` because `entry.ts`'s `reloadTasks` returns this shape
   * too, and `entry.ts` cannot import from `dispatch.ts` — that is the direction the wiring runs.
   */
  complete: boolean;
}

// ── Loaded settings allow rules ────────────────────────────────────────────────

/**
 * The settings file an allow rule was loaded FROM — the two sources the frontier launch names in
 * `--setting-sources user,project`.
 *
 * The source is part of the rule because a path glob is resolved relative to the file that declares
 * it: `Edit(**)` in the project file scopes the checkout the worker runs in, while the same rule in
 * the USER file scopes the whole home directory. Without the tag the second read as covered by the
 * lane's slot-scoped `Edit(./**)`.
 */
export type SettingsAllowSource = 'user' | 'project';

export interface SettingsAllowRule {
  rule: string;
  source: SettingsAllowSource;
}
