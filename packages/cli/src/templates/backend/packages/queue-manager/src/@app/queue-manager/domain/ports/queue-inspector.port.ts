/**
 * QueueInspectorPort — Aurora-owned types for queue inspection.
 * Maps over the bull-board adapter's results; the adapter translates
 * bull-board typings to these DTOs before they cross the domain boundary.
 * No bull-board shapes leak outside infrastructure/adapters.
 */

/** Retention window shared by both completed and failed policies. */
export interface QueueManagerRetentionWindow {
  count?: number;
  age?: number;
}

export interface QueueRetentionPolicy {
  completed?: QueueManagerRetentionWindow;
  failed?: QueueManagerRetentionWindow;
}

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

export interface QueueManagerQueueSummary {
  name: string;
  counts: QueueManagerJobCounts;
  isPaused: boolean;
  retention?: QueueRetentionPolicy;
}

export interface QueueManagerJobJson {
  id: string | number | null | undefined;
  name: string;
  timestamp: number;
  processedOn: number | null | undefined;
  finishedOn: number | null | undefined;
  attemptsMade: number;
  failedReason: string;
  stacktrace: string[];
  data: unknown;
  returnValue: unknown;
  opts: unknown;
  delay: number | undefined;
  progress: string | boolean | number | object;
}

export interface QueueManagerJob {
  json: QueueManagerJobJson;
  state: string;
  logs: string[];
}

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

export interface QueueManagerMetrics {
  meta: {
    count: number;
    prevTS: number;
    prevCount: number;
  };
  data: number[];
  count: number;
}

export interface QueueManagerPaginatedJobs {
  jobs: QueueManagerJobJson[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export const QUEUE_INSPECTOR_PORT = Symbol('QUEUE_INSPECTOR_PORT');

export interface IQueueInspectorPort {
  getQueues(): Promise<QueueManagerQueueSummary[]>;
  findQueue(name: string): Promise<QueueManagerQueueSummary | null>;
  paginateJobs(
    queueName: string,
    status: string,
    page: number,
    pageSize: number,
  ): Promise<QueueManagerPaginatedJobs>;
  findJob(queueName: string, jobId: string): Promise<QueueManagerJob | null>;
  getRedisStats(): Promise<QueueManagerRedisStats>;
  getMetrics(
    queueName: string,
    type: 'completed' | 'failed',
    start?: number,
    end?: number,
  ): Promise<QueueManagerMetrics>;

  retryJob(queueName: string, jobId: string): Promise<void>;
  retryAllJobs(queueName: string): Promise<void>;
  promoteJob(queueName: string, jobId: string): Promise<void>;
  promoteAllJobs(queueName: string): Promise<void>;
  pauseQueue(queueName: string): Promise<void>;
  resumeQueue(queueName: string): Promise<void>;

  addJob(
    queueName: string,
    name: string,
    data: unknown,
    opts: unknown,
  ): Promise<QueueManagerJobJson>;
  duplicateJob(
    queueName: string,
    jobId: string,
    name: string,
    data: unknown,
    opts: unknown,
  ): Promise<QueueManagerJobJson>;
  updateJobData(queueName: string, jobId: string, data: unknown): Promise<void>;

  cleanQueue(queueName: string, status: string, graceMs: number): Promise<void>;
  emptyQueue(queueName: string): Promise<void>;
  obliterateQueue(queueName: string): Promise<void>;
}
