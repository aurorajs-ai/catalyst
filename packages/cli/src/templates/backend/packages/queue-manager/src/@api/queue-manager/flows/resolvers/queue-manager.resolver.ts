/**
 * Queue-manager GraphQL resolvers — four resolver classes, one per permission tier.
 *
 * Tier mapping (Design D5):
 *   QueueManagerReadResolver    → @Auth('queue-manager.read')
 *   QueueManagerOperateResolver → @Auth('queue-manager.operate')
 *   QueueManagerAuthorResolver  → @Auth('queue-manager.author')
 *   QueueManagerDestroyResolver → @Auth('queue-manager.destroy')
 *
 * HR-FLOWS-001 COMPLY: logic lives here, not duplicated across transports.
 * Business guards (obliterate-paused, retry-state) are enforced inside the
 * resolver body, before any side effect.
 */
import type {
  IQueueInspectorPort,
  QueueManagerJob,
  QueueManagerJobJson,
  QueueManagerMetrics,
  QueueManagerPaginatedJobs,
  QueueManagerQueueSummary,
  QueueManagerRedisStats,
} from '@app/queue-manager/domain/ports/index.js';
import { QUEUE_INSPECTOR_PORT } from '@app/queue-manager/domain/ports/index.js';
import {
  QueueManagerGetQueueLoadHistoryService,
  QueueManagerGetQueueLoadService,
  type QueueLoadHistoryRange,
  type QueueManagerQueueLoadHistorySeries,
  type QueueManagerQueueLoadOverview,
} from '@app/queue-manager/shared/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';

const RETRYABLE_STATES = new Set(['failed', 'completed']);

// ─── READ ───────────────────────────────────────────────────────────────────

@Auth('queue-manager.read')
@Injectable()
@Resolver()
export class QueueManagerReadResolver {
  constructor(
    @Inject(QUEUE_INSPECTOR_PORT) private readonly port: IQueueInspectorPort,
    private readonly queueLoadService: QueueManagerGetQueueLoadService,
    private readonly queueLoadHistoryService: QueueManagerGetQueueLoadHistoryService,
  ) {}

  @Query('queueManagerGetQueueLoad')
  async getQueueLoad(): Promise<QueueManagerQueueLoadOverview> {
    return this.queueLoadService.main();
  }

  @Query('queueManagerGetQueueLoadHistory')
  async getQueueLoadHistory(
    @Args('range') range: QueueLoadHistoryRange,
    @Timezone() timezone: string,
  ): Promise<QueueManagerQueueLoadHistorySeries[]> {
    return this.queueLoadHistoryService.main(range, timezone);
  }

  @Query('queueManagerGetQueues')
  async getQueues(): Promise<QueueManagerQueueSummary[]> {
    return this.port.getQueues();
  }

  @Query('queueManagerFindQueue')
  async findQueue(@Args('name') name: string): Promise<QueueManagerQueueSummary | null> {
    return this.port.findQueue(name);
  }

  @Query('queueManagerPaginateJobs')
  async paginateJobs(
    @Args('queueName') queueName: string,
    @Args('status') status: string,
    @Args('page') page: number,
    @Args('pageSize') pageSize: number,
  ): Promise<QueueManagerPaginatedJobs> {
    return this.port.paginateJobs(queueName, status, page, pageSize);
  }

  @Query('queueManagerFindJob')
  async findJob(
    @Args('queueName') queueName: string,
    @Args('jobId') jobId: string,
  ): Promise<QueueManagerJob | null> {
    return this.port.findJob(queueName, jobId);
  }

  @Query('queueManagerGetRedisStats')
  async getRedisStats(): Promise<QueueManagerRedisStats> {
    return this.port.getRedisStats();
  }

  @Query('queueManagerGetMetrics')
  async getMetrics(
    @Args('queueName') queueName: string,
    @Args('type') type: string,
    @Args('start') start?: number,
    @Args('end') end?: number,
  ): Promise<QueueManagerMetrics> {
    return this.port.getMetrics(queueName, type as 'completed' | 'failed', start, end);
  }
}

// ─── OPERATE ────────────────────────────────────────────────────────────────

@Auth('queue-manager.operate')
@Injectable()
@Resolver()
export class QueueManagerOperateResolver {
  constructor(@Inject(QUEUE_INSPECTOR_PORT) private readonly port: IQueueInspectorPort) {}

  @Mutation('queueManagerRetryJob')
  async retryJob(
    @Args('queueName') queueName: string,
    @Args('jobId') jobId: string,
  ): Promise<boolean> {
    const job = await this.port.findJob(queueName, jobId);

    if (!job) {
      throw new NotFoundException(`Job "${jobId}" not found in queue "${queueName}".`);
    }

    if (!RETRYABLE_STATES.has(job.state)) {
      throw new BadRequestException(
        `Job "${jobId}" is in state "${job.state}" and cannot be retried. ` +
          `Only failed or completed jobs are retryable.`,
      );
    }

    await this.port.retryJob(queueName, jobId);
    return true;
  }

  @Mutation('queueManagerRetryAllJobs')
  async retryAllJobs(@Args('queueName') queueName: string): Promise<boolean> {
    await this.port.retryAllJobs(queueName);
    return true;
  }

  @Mutation('queueManagerPromoteJob')
  async promoteJob(
    @Args('queueName') queueName: string,
    @Args('jobId') jobId: string,
  ): Promise<boolean> {
    await this.port.promoteJob(queueName, jobId);
    return true;
  }

  @Mutation('queueManagerPromoteAllJobs')
  async promoteAllJobs(@Args('queueName') queueName: string): Promise<boolean> {
    await this.port.promoteAllJobs(queueName);
    return true;
  }

  @Mutation('queueManagerPauseQueue')
  async pauseQueue(@Args('queueName') queueName: string): Promise<boolean> {
    await this.port.pauseQueue(queueName);
    return true;
  }

  @Mutation('queueManagerResumeQueue')
  async resumeQueue(@Args('queueName') queueName: string): Promise<boolean> {
    await this.port.resumeQueue(queueName);
    return true;
  }
}

// ─── AUTHOR ─────────────────────────────────────────────────────────────────

@Auth('queue-manager.author')
@Injectable()
@Resolver()
export class QueueManagerAuthorResolver {
  constructor(@Inject(QUEUE_INSPECTOR_PORT) private readonly port: IQueueInspectorPort) {}

  @Mutation('queueManagerAddJob')
  async addJob(
    @Args('queueName') queueName: string,
    @Args('name') name: string,
    @Args('data') data: unknown,
    @Args('opts') opts?: unknown,
  ): Promise<QueueManagerJobJson> {
    return this.port.addJob(queueName, name, data, opts);
  }

  @Mutation('queueManagerDuplicateJob')
  async duplicateJob(
    @Args('queueName') queueName: string,
    @Args('jobId') jobId: string,
    @Args('name') name: string,
    @Args('data') data: unknown,
    @Args('opts') opts?: unknown,
  ): Promise<QueueManagerJobJson> {
    return this.port.duplicateJob(queueName, jobId, name, data, opts);
  }

  @Mutation('queueManagerUpdateJobData')
  async updateJobData(
    @Args('queueName') queueName: string,
    @Args('jobId') jobId: string,
    @Args('data') data: unknown,
  ): Promise<boolean> {
    await this.port.updateJobData(queueName, jobId, data);
    return true;
  }
}

// ─── DESTROY ────────────────────────────────────────────────────────────────

@Auth('queue-manager.destroy')
@Injectable()
@Resolver()
export class QueueManagerDestroyResolver {
  constructor(@Inject(QUEUE_INSPECTOR_PORT) private readonly port: IQueueInspectorPort) {}

  @Mutation('queueManagerCleanQueue')
  async cleanQueue(
    @Args('queueName') queueName: string,
    @Args('status') status: string,
    @Args('graceMs') graceMs: number,
  ): Promise<boolean> {
    await this.port.cleanQueue(queueName, status, graceMs);
    return true;
  }

  @Mutation('queueManagerEmptyQueue')
  async emptyQueue(@Args('queueName') queueName: string): Promise<boolean> {
    await this.port.emptyQueue(queueName);
    return true;
  }

  @Mutation('queueManagerObliterateQueue')
  async obliterateQueue(@Args('queueName') queueName: string): Promise<boolean> {
    const queue = await this.port.findQueue(queueName);

    if (!queue) {
      throw new NotFoundException(`Queue "${queueName}" is not registered.`);
    }

    if (!queue.isPaused) {
      throw new BadRequestException(
        `Queue "${queueName}" must be paused before it can be obliterated. ` +
          `Call queueManagerPauseQueue first.`,
      );
    }

    await this.port.obliterateQueue(queueName);
    return true;
  }
}
