// ─── Job counts ───────────────────────────────────────────────────────────────

export interface QueueManagerJobCounts {
  latest: number;
  active: number;
  waiting: number;
  waitingChildren: number;
  prioritized: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: number;
}

// ─── Retention policy ────────────────────────────────────────────────────────

/** Retention window shared by both completed and failed policies. */
export interface QueueManagerRetentionWindow {
  count?: number | null;
  age?: number | null;
}

export interface QueueManagerRetention {
  completed?: QueueManagerRetentionWindow | null;
  failed?: QueueManagerRetentionWindow | null;
}

// ─── Queue ────────────────────────────────────────────────────────────────────

export interface QueueManagerQueueSummary {
  name: string;
  counts: QueueManagerJobCounts;
  isPaused: boolean;
  retention?: QueueManagerRetention | null;
}

// ─── Job ──────────────────────────────────────────────────────────────────────

export interface QueueManagerJobJson {
  id?: string;
  name: string;
  timestamp: number;
  processedOn?: number;
  finishedOn?: number;
  attemptsMade: number;
  failedReason?: string | null;
  stacktrace: string[];
  data?: unknown;
  returnValue?: unknown;
  opts?: unknown;
  delay?: number;
  progress?: unknown;
}

export interface QueueManagerJob {
  json: QueueManagerJobJson;
  state: string;
  logs: string[];
}

export interface QueueManagerPaginatedJobs {
  jobs: QueueManagerJobJson[];
  totalCount: number;
  page: number;
  pageSize: number;
}

// ─── Redis stats ──────────────────────────────────────────────────────────────

export interface QueueManagerRedisMemory {
  used: number;
  total: number;
  peak: number;
  fragmentationRatio: number;
}

export interface QueueManagerRedisClients {
  connected: number;
  blocked: number;
}

export interface QueueManagerRedisStats {
  version: string;
  mode: string;
  port: number;
  os: string;
  uptime: number;
  memory: QueueManagerRedisMemory;
  clients: QueueManagerRedisClients;
}

// ─── Job status tabs ──────────────────────────────────────────────────────────

export type JobStatus =
  | 'latest'
  | 'active'
  | 'waiting'
  | 'waiting-children'
  | 'prioritized'
  | 'completed'
  | 'failed'
  | 'delayed'
  | 'paused';

export const JOB_STATUSES: JobStatus[] = [
  'latest',
  'active',
  'waiting',
  'waiting-children',
  'prioritized',
  'completed',
  'failed',
  'delayed',
  'paused',
];

export function getCountForStatus(counts: QueueManagerJobCounts, status: JobStatus): number {
  switch (status) {
    case 'latest':
      return counts.latest;
    case 'active':
      return counts.active;
    case 'waiting':
      return counts.waiting;
    case 'waiting-children':
      return counts.waitingChildren;
    case 'prioritized':
      return counts.prioritized;
    case 'completed':
      return counts.completed;
    case 'failed':
      return counts.failed;
    case 'delayed':
      return counts.delayed;
    case 'paused':
      return counts.paused;
  }
}

// ─── Status color maps (bull-board legend) ────────────────────────────────────

/** Background color per status — use for indicator dots (inline-block size-2 rounded-full). */
export const QUEUE_STATUS_DOT: Record<string, string> = {
  latest: 'bg-muted-foreground',
  active: 'bg-blue-500',
  waiting: 'bg-amber-500',
  'waiting-children': 'bg-orange-500',
  prioritized: 'bg-purple-500',
  completed: 'bg-green-500',
  failed: 'bg-red-500',
  delayed: 'bg-violet-500',
  paused: 'bg-slate-400',
};

/** Text color per status — use for non-zero count cells. */
export const QUEUE_STATUS_TEXT: Record<string, string> = {
  latest: 'text-muted-foreground',
  active: 'text-blue-600',
  waiting: 'text-amber-600',
  'waiting-children': 'text-orange-600',
  prioritized: 'text-purple-600',
  completed: 'text-green-600',
  failed: 'text-red-600',
  delayed: 'text-violet-600',
  paused: 'text-slate-500',
};

/** Statuses for which retry is valid (failed or completed) */
export const RETRYABLE_STATUSES: JobStatus[] = ['failed', 'completed'];
/** Statuses for which promote is valid (delayed, waiting, prioritized) */
export const PROMOTABLE_STATUSES: JobStatus[] = ['delayed', 'waiting', 'prioritized'];

export function canRetryStatus(status: string): boolean {
  return RETRYABLE_STATUSES.includes(status as JobStatus);
}

export function canPromoteStatus(status: string): boolean {
  return PROMOTABLE_STATUSES.includes(status as JobStatus);
}

/**
 * Formats a retention age in seconds to a human-readable string.
 * Returns days when the value is >= 86400s and divisible by 86400, else hours.
 */
export function formatRetentionAge(seconds: number): string {
  const SECONDS_PER_DAY = 86400;
  const SECONDS_PER_HOUR = 3600;
  if (seconds >= SECONDS_PER_DAY && seconds % SECONDS_PER_DAY === 0) {
    return `${seconds / SECONDS_PER_DAY}d`;
  }
  return `${Math.round(seconds / SECONDS_PER_HOUR)}h`;
}
