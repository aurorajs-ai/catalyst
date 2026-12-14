import { RequestContext } from '@aurorajs.dev/core-back';
import {
  QUEUE_MANAGER_LOAD_SWEEP_CONCURRENCY,
  QUEUE_MANAGER_LOAD_SWEEP_QUEUE,
} from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QueueManagerLoadSweepService } from '../services/queue-manager-load-sweep.service.js';

/** Consumes the scheduled sweep job. The sweep queue is the meter: it is not a registered queue. */
@Injectable()
@Processor(QUEUE_MANAGER_LOAD_SWEEP_QUEUE, { concurrency: QUEUE_MANAGER_LOAD_SWEEP_CONCURRENCY })
export class QueueManagerLoadSweepWorker extends WorkerHost {
  private readonly logger = new Logger(QueueManagerLoadSweepWorker.name);

  constructor(private readonly sweep: QueueManagerLoadSweepService) {
    super();
  }

  async process(job: Job): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      await this.sweep.main();
    });
  }

  @OnWorkerEvent('failed')
  onWorkerFailed(job: Job | undefined, error: Error): void {
    this.logger.error(`Load sweep job ${job?.id} failed: ${error.message}`, error.stack);
  }
}
