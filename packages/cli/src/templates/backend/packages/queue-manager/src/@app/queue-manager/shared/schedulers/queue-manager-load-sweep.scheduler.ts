import { RequestContext } from '@aurorajs.dev/core-back';
import { QUEUE_MANAGER_LOAD_SWEEP_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { Queue } from 'bullmq';

/**
 * Keeps the single cron job scheduler of the load sweep. A `pattern` (not `every`) aligns buckets
 * to :00, :05, ... so each clock hour holds exactly 12 rows; BullMQ hands each scheduled job to
 * one worker, so the sweep runs once per slot however many instances are up.
 */
@Injectable()
export class QueueManagerLoadSweepScheduler implements OnApplicationBootstrap {
  constructor(@InjectQueue(QUEUE_MANAGER_LOAD_SWEEP_QUEUE) private readonly queue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      'queue-manager:load-sweep',
      { pattern: '*/5 * * * *' },
      {
        name: 'load-sweep',
        data: RequestContext.toScheduledJobData({}, 'queue-manager.load-sweep'),
      },
    );
  }
}
