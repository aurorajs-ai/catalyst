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
} as const;

export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS];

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

/** One dispatch cap per lane (design.md — Component design, Slot pool). */
export const LANE_CAPACITY: Readonly<Record<Lane, number>> = {
  [LANE.LOCAL]: 1,
  [LANE.FRONTIER]: 2,
};

/** Dispatch attempts are capped at 3 (design.md decision (k), spec: "Failure path…"). */
export const MAX_DISPATCH_ATTEMPTS = 3;

// ── Task (a backlog board item, as read by the dispatcher) ────────────────────

export interface Task {
  id: string;
  status: TaskStatus;
  /** Missing when the task has not been triaged yet — the first dispatch guard catches this. */
  tier?: Tier;
  lane?: Lane;
  path?: ExecutionPath;
  bc?: string;
  filesToTouch: string[];
  /** Ids of tasks this one depends on (`--depends-on`); may reference an id absent from the board. */
  dependsOn: string[];
  attempts: number;
  parentId?: string;
  priority: number;
  /** Epoch ms the task entered `Queued` — the tie-breaker after priority. */
  queuedAt: number;
}

/** The subset of board state the dispatcher needs to resolve dependencies. */
export interface Board {
  tasksById: Readonly<Record<string, Task>>;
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
}

export interface SlotRegistry {
  slots: SlotInfo[];
}

// ── Dispatch lock (`locks/<TASK_ID>.json`) ─────────────────────────────────────

export interface DispatchLock {
  taskId: string;
  slot: string;
  pid: number;
  /** ISO timestamps: dispatch start, and last heartbeat while the worker streams events. */
  startedAt: string;
  heartbeatAt: string;
  lane: Lane;
  attempt: number;
  branch: string;
}
