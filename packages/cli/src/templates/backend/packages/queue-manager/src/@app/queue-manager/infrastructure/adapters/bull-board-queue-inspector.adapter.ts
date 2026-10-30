/**
 * BullBoardQueueInspectorAdapter — implements IQueueInspectorPort using
 * @bull-board/api/bullMQAdapter as the underlying access layer.
 *
 * Design D3: builds a BullMQAdapter per registered queue name, injecting the
 * global Redis connection options. Maps bull-board's own typings to Aurora DTOs.
 * HR-ACL-001 COMPLY: bull-board typings are mapped inside this adapter; no double-cast
 * leaks into the public contract.
 *
 * The adapter does NOT call createBullBoard(), does NOT import @bull-board/ui or
 * any server adapter. It only uses BullMQAdapter.
 */
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import type { QueueJobJson } from '@bull-board/api/typings/app';
import { Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import type { ConnectionOptions } from 'bullmq';
import { Queue } from 'bullmq';
import type {
  IQueueInspectorPort,
  IQueueLoadReaderPort,
  QueueLoadFinishedJob,
  QueueLoadMeasurement,
  QueueManagerJob,
  QueueManagerJobCounts,
  QueueManagerJobJson,
  QueueManagerMetrics,
  QueueManagerPaginatedJobs,
  QueueManagerQueueSummary,
  QueueManagerRedisStats,
  QueueRetentionPolicy,
} from '../../domain/ports/index.js';
import {
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from '../../domain/ports/index.js';

// Redis-info raw fields we parse for the stats DTO
const REDIS_INFO_KEYS = {
  version: 'redis_version',
  mode: 'redis_mode',
  port: 'tcp_port',
  os: 'os',
  uptime: 'uptime_in_seconds',
  usedMemory: 'used_memory',
  maxMemory: 'maxmemory',
  peakMemory: 'used_memory_peak',
  fragRatio: 'mem_fragmentation_ratio',
  connectedClients: 'connected_clients',
  blockedClients: 'blocked_clients',
} as const;

/**
 * Parse a redis INFO string (key:value\r\n lines) into a plain record.
 */
function parseRedisInfo(raw: string): Record<string, string> {
  const record: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;
    const key = line.slice(0, colonIndex).trim();
    const value = line.slice(colonIndex + 1).trim();
    record[key] = value;
  }
  return record;
}

/**
 * Map a bull-board QueueJobJson to our Aurora DTO (QueueManagerJobJson).
 * This is the only place where bull-board field names (returnvalue, etc.) are
 * translated to our API contract — changes to bull-board internals are isolated here.
 *
 * Accepts bull-board's canonical QueueJobJson type — no double-cast needed.
 */
function mapQueueJobJsonToDto(raw: QueueJobJson): QueueManagerJobJson {
  return {
    id: raw.id,
    name: raw.name,
    timestamp: raw.timestamp,
    processedOn: raw.processedOn,
    finishedOn: raw.finishedOn,
    attemptsMade: raw.attemptsMade,
    failedReason: raw.failedReason,
    stacktrace: raw.stacktrace ?? [],
    data: raw.data,
    // bull-board uses 'returnvalue' (lowercase v); our DTO uses 'returnValue'
    returnValue: raw.returnvalue,
    opts: raw.opts,
    delay: raw.delay,
    progress: raw.progress,
  };
}

/**
 * Map bull-board JobCounts (typed as Record<Status, number> where Status includes
 * 'waiting-children') to our camelCase DTO (QueueManagerJobCounts).
 *
 * Both bull-board's JobCounts and BullMQ's getJobCounts() result are assignable to
 * Record<string, number> so no cast is needed.
 */
function mapJobCounts(raw: Record<string, number>): QueueManagerJobCounts {
  return {
    latest: raw['latest'] ?? 0,
    active: raw['active'] ?? 0,
    waiting: raw['waiting'] ?? 0,
    // bull-board uses kebab-case 'waiting-children'; our DTO uses camelCase
    waitingChildren: raw['waiting-children'] ?? 0,
    prioritized: raw['prioritized'] ?? 0,
    completed: raw['completed'] ?? 0,
    failed: raw['failed'] ?? 0,
    delayed: raw['delayed'] ?? 0,
    paused: raw['paused'] ?? 0,
  };
}

/** Type guard for jobs that expose the BullMQ updateData method at runtime. */
interface JobWithUpdateData {
  updateData(data: unknown): Promise<void>;
}

function hasUpdateData(job: unknown): job is JobWithUpdateData {
  return typeof (job as Record<string, unknown>)['updateData'] === 'function';
}

// Job hash fields the load measurement reads. HMGET returns them positionally, in this order.
const LOAD_HASH_FIELDS = ['timestamp', 'delay', 'processedOn', 'finishedOn', 'atm', 'stc'] as const;

// BullMQ types `queue.getBackend().client` as a minimal IRedisClient with no ZRANGEBYSCORE and no
// HMGET on its pipeline, but the object is an ioredis client that has both. Narrow it with a runtime
// guard, the same way `hasUpdateData` narrows a Job, instead of casting through `unknown`.
interface LoadRedisPipeline {
  hmget(key: string, ...fields: string[]): LoadRedisPipeline;
  exec(): Promise<[Error | null, unknown][] | null>;
}

interface LoadRedisClient {
  zrangebyscore(key: string, min: string, max: string): Promise<string[]>;
  pipeline(): LoadRedisPipeline;
}

function isLoadRedisClient(client: unknown): client is LoadRedisClient {
  const candidate = client as Record<string, unknown>;
  return (
    typeof candidate['zrangebyscore'] === 'function' && typeof candidate['pipeline'] === 'function'
  );
}

function parseHashNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Returns null when the hash is gone (every field null): the job was evicted after the set read. */
function parseFinishedJob(fields: (string | null)[]): QueueLoadFinishedJob | null {
  const timestamp = parseHashNumber(fields[0]);
  if (timestamp === null) return null;
  return {
    timestamp,
    delay: parseHashNumber(fields[1]) ?? 0,
    processedOn: parseHashNumber(fields[2]),
    finishedOn: parseHashNumber(fields[3]),
    attemptsMade: parseHashNumber(fields[4]) ?? 0,
    stalledCount: parseHashNumber(fields[5]) ?? 0,
  };
}

@Injectable()
export class BullBoardQueueInspectorAdapter
  implements IQueueInspectorPort, IQueueLoadReaderPort, OnApplicationShutdown
{
  private readonly logger = new Logger(BullBoardQueueInspectorAdapter.name);
  private readonly adapters: Map<string, BullMQAdapter>;
  // BullMQAdapter keeps its Queue private and exposes no close(), so the raw handles have to be
  // kept alongside the wrappers to be able to shut their ioredis sockets down.
  private readonly queues: Queue[];
  private readonly queueByName = new Map<string, Queue>();

  constructor(
    @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) private readonly queueNames: string[],
    @Inject('QUEUE_MANAGER_REDIS_CONNECTION') private readonly connection: ConnectionOptions,
    @Inject(QUEUE_RETENTION_TOKEN)
    private readonly retentionByQueue: Record<string, QueueRetentionPolicy>,
  ) {
    this.adapters = new Map<string, BullMQAdapter>();
    this.queues = [];
    for (const name of queueNames) {
      const queue = new Queue(name, { connection });
      this.queues.push(queue);
      this.queueByName.set(name, queue);
      this.adapters.set(name, new BullMQAdapter(queue));
    }
  }

  /**
   * These Queues are built by hand for bull-board inspection only, never through
   * `BullModule.registerQueueAsync`, so NestJS wires no teardown for them: without this hook their
   * ioredis sockets survive `app.close()` and hold the Node event loop open, hanging the whole
   * acceptance suite. Mirrors `ReportEngineModule`'s fix for the identical leak class.
   *
   * `onApplicationShutdown`, not `onModuleDestroy`: the destroy hooks run BEFORE `dispose()` closes
   * the HTTP server, so closing here would leave in-flight queue-manager requests reading from a
   * closed Queue. It is also the phase @nestjs/bullmq uses for the queues it owns.
   *
   * `allSettled`, not `all`: `Queue.close()` rethrows non-connection errors, and `callShutdownHook`
   * walks the modules sequentially with no try/catch, so one unreachable queue would skip the
   * shutdown hook of every module after this one — including the pool `ReportEngineModule` ends.
   *
   * Note this only runs where something calls `app.close()`, which today means the e2e teardown:
   * the app never calls `enableShutdownHooks()`, so a SIGTERM in production closes nothing.
   */
  async onApplicationShutdown(): Promise<void> {
    const outcomes = await Promise.allSettled(this.queues.map((queue) => queue.close()));
    for (const [index, outcome] of outcomes.entries()) {
      if (outcome.status === 'rejected') {
        // `queues` is pushed one per iteration over `queueNames`, so the indexes stay aligned.
        this.logger.warn(
          `Failed to close the inspection queue "${this.queueNames[index]}"`,
          outcome.reason instanceof Error ? outcome.reason.stack : String(outcome.reason),
        );
      }
    }
  }

  private getAdapter(queueName: string): BullMQAdapter {
    const adapter = this.adapters.get(queueName);
    if (!adapter) {
      throw new Error(`Queue "${queueName}" is not registered in the queue-manager registry.`);
    }
    return adapter;
  }

  async measureQueueLoad(
    queueName: string,
    windowStart: Date,
    windowEnd: Date,
  ): Promise<QueueLoadMeasurement> {
    const queue = this.queueByName.get(queueName);
    if (!queue) {
      throw new Error(`Queue "${queueName}" is not registered in the queue-manager registry.`);
    }

    // No BullMQ getter reads a finished set by score, and Job.fromId would load every job payload.
    const rawClient = await queue.getBackend().client;
    if (!isLoadRedisClient(rawClient)) {
      throw new Error(`The Redis client of queue "${queueName}" cannot read a set by score.`);
    }
    const client: LoadRedisClient = rawClient;
    const min = `(${windowStart.getTime()}`;
    const max = `${windowEnd.getTime()}`;
    const [completedIds, failedIds] = await Promise.all([
      client.zrangebyscore(queue.keys.completed, min, max),
      client.zrangebyscore(queue.keys.failed, min, max),
    ]);

    const ids = [...completedIds, ...failedIds];
    const hashes: (string | null)[][] = [];
    if (ids.length > 0) {
      const pipeline = client.pipeline();
      for (const id of ids) pipeline.hmget(queue.toKey(id), ...LOAD_HASH_FIELDS);
      const replies = (await pipeline.exec()) ?? [];
      for (const [error, fields] of replies) {
        if (error) throw error;
        hashes.push(fields as (string | null)[]);
      }
    }

    const completed: QueueLoadFinishedJob[] = [];
    const failed: QueueLoadFinishedJob[] = [];
    let missingJobHashes = 0;
    hashes.forEach((fields, index) => {
      const job = parseFinishedJob(fields);
      if (!job) missingJobHashes++;
      else if (index < completedIds.length) completed.push(job);
      else failed.push(job);
    });

    const [rawCounts, workers, isPaused] = await Promise.all([
      queue.getJobCounts(),
      queue.getWorkersCount(),
      queue.isPaused(),
    ]);

    return {
      queueName,
      completed,
      failed,
      missingJobHashes,
      counts: mapJobCounts(rawCounts),
      workers,
      isPaused,
    };
  }

  async getQueues(): Promise<QueueManagerQueueSummary[]> {
    const summaries: QueueManagerQueueSummary[] = [];
    for (const [name, adapter] of this.adapters) {
      const rawCounts = await adapter.getJobCounts();
      const isPaused = await adapter.isPaused();
      summaries.push({
        name,
        counts: mapJobCounts(rawCounts),
        isPaused,
        retention: this.retentionByQueue[name],
      });
    }
    return summaries;
  }

  async findQueue(name: string): Promise<QueueManagerQueueSummary | null> {
    const adapter = this.adapters.get(name);
    if (!adapter) return null;

    const rawCounts = await adapter.getJobCounts();
    const isPaused = await adapter.isPaused();
    return {
      name,
      counts: mapJobCounts(rawCounts),
      isPaused,
      retention: this.retentionByQueue[name],
    };
  }

  async paginateJobs(
    queueName: string,
    status: string,
    page: number,
    pageSize: number,
  ): Promise<QueueManagerPaginatedJobs> {
    const adapter = this.getAdapter(queueName);
    const start = (page - 1) * pageSize;
    const end = start + pageSize - 1;
    // status is a runtime value; cast to the union type bull-board expects
    const rawJobs = await adapter.getJobs([status as 'failed'], start, end);
    const rawCounts = await adapter.getJobCounts();
    const counts = mapJobCounts(rawCounts);

    // Resolve count for the requested status (camelCase key lookup)
    const camelStatus = status.replace(/-([a-z])/g, (_match, letter: string) =>
      letter.toUpperCase(),
    ) as keyof QueueManagerJobCounts;
    const totalCount = counts[camelStatus] ?? 0;

    const jobs = rawJobs.map((rawJob) => mapQueueJobJsonToDto(rawJob.toJSON()));

    return {
      jobs,
      totalCount,
      page,
      pageSize,
    };
  }

  async findJob(queueName: string, jobId: string): Promise<QueueManagerJob | null> {
    const adapter = this.getAdapter(queueName);
    const rawJob = await adapter.getJob(jobId);
    if (!rawJob) return null;

    const jobJson = rawJob.toJSON();
    const state = await rawJob.getState();
    const logs = await adapter.getJobLogs(jobId);

    return {
      json: mapQueueJobJsonToDto(jobJson),
      state: state as string,
      logs,
    };
  }

  async getRedisStats(): Promise<QueueManagerRedisStats> {
    // All adapters share the same Redis connection; use the first one
    const firstAdapterEntry = this.adapters.values().next();
    if (firstAdapterEntry.done || !firstAdapterEntry.value) {
      throw new Error('No queues registered — cannot retrieve Redis stats.');
    }

    const rawInfo = await firstAdapterEntry.value.getRedisInfo();
    const info = parseRedisInfo(rawInfo);

    return {
      version: info[REDIS_INFO_KEYS.version] ?? '',
      mode: info[REDIS_INFO_KEYS.mode] ?? 'standalone',
      port: Number(info[REDIS_INFO_KEYS.port] ?? 6379),
      os: info[REDIS_INFO_KEYS.os] ?? '',
      uptime: Number(info[REDIS_INFO_KEYS.uptime] ?? 0),
      memory: {
        used: Number(info[REDIS_INFO_KEYS.usedMemory] ?? 0),
        total: Number(info[REDIS_INFO_KEYS.maxMemory] ?? 0),
        peak: Number(info[REDIS_INFO_KEYS.peakMemory] ?? 0),
        fragmentationRatio: Number(info[REDIS_INFO_KEYS.fragRatio] ?? 1),
      },
      clients: {
        connected: Number(info[REDIS_INFO_KEYS.connectedClients] ?? 0),
        blocked: Number(info[REDIS_INFO_KEYS.blockedClients] ?? 0),
      },
    };
  }

  async getMetrics(
    queueName: string,
    type: 'completed' | 'failed',
    start?: number,
    end?: number,
  ): Promise<QueueManagerMetrics> {
    const adapter = this.getAdapter(queueName);
    const raw = await adapter.getMetrics(type, start, end);
    return {
      meta: raw.meta,
      data: raw.data,
      count: raw.count,
    };
  }

  async retryJob(queueName: string, jobId: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    const rawJob = await adapter.getJob(jobId);
    if (!rawJob) throw new Error(`Job ${jobId} not found in queue ${queueName}`);
    await rawJob.retry();
  }

  async retryAllJobs(queueName: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    const failedJobs = await adapter.getJobs(['failed'], 0, -1);
    for (const job of failedJobs) {
      await job.retry('failed');
    }
  }

  async promoteJob(queueName: string, jobId: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    const rawJob = await adapter.getJob(jobId);
    if (!rawJob) throw new Error(`Job ${jobId} not found in queue ${queueName}`);
    await rawJob.promote();
  }

  async promoteAllJobs(queueName: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    await adapter.promoteAll();
  }

  async pauseQueue(queueName: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    await adapter.pause();
  }

  async resumeQueue(queueName: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    await adapter.resume();
  }

  async addJob(
    queueName: string,
    name: string,
    data: unknown,
    opts: unknown,
  ): Promise<QueueManagerJobJson> {
    const adapter = this.getAdapter(queueName);
    const newJob = await adapter.addJob(name, data, opts as Record<string, unknown>);
    return mapQueueJobJsonToDto(newJob.toJSON());
  }

  async duplicateJob(
    queueName: string,
    jobId: string,
    name: string,
    data: unknown,
    opts: unknown,
  ): Promise<QueueManagerJobJson> {
    const adapter = this.getAdapter(queueName);
    const original = await adapter.getJob(jobId);
    const originalJson: QueueJobJson | Record<string, unknown> = original ? original.toJSON() : {};
    const mergedData = data !== undefined ? data : originalJson['data'];
    const mergedOpts = opts !== undefined ? opts : originalJson['opts'];
    const newJob = await adapter.addJob(name, mergedData, mergedOpts as Record<string, unknown>);
    return mapQueueJobJsonToDto(newJob.toJSON());
  }

  async updateJobData(queueName: string, jobId: string, data: unknown): Promise<void> {
    const adapter = this.getAdapter(queueName);
    const rawJob = await adapter.getJob(jobId);
    if (!rawJob) throw new Error(`Job ${jobId} not found in queue ${queueName}`);
    // BullMQ Job exposes updateData at runtime; use the type guard to narrow safely.
    if (hasUpdateData(rawJob)) {
      await rawJob.updateData(data);
    } else {
      throw new Error(`Job ${jobId} in queue ${queueName} does not support data updates.`);
    }
  }

  async cleanQueue(queueName: string, status: string, graceMs: number): Promise<void> {
    const adapter = this.getAdapter(queueName);
    // status is a runtime value; cast to the union type bull-board expects
    await adapter.clean(status as 'failed', graceMs);
  }

  async emptyQueue(queueName: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    await adapter.empty();
  }

  async obliterateQueue(queueName: string): Promise<void> {
    const adapter = this.getAdapter(queueName);
    await adapter.obliterate();
  }
}
