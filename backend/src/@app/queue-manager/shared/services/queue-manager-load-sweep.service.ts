import { QueueManagerCreateQueueLoadSnapshotInput } from '@api/graphql.js';
import type {
  IQueueLoadReaderPort,
  QueueRetentionPolicy,
} from '@app/queue-manager/domain/ports/index.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_LOAD_READER_PORT,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from '@app/queue-manager/domain/ports/index.js';
import {
  QueueManagerCreateQueueLoadSnapshotService,
  QueueManagerFindQueueLoadSnapshotService,
} from '@app/queue-manager/queue-load-snapshot/index.js';
import {
  queueManagerHasPossibleRetentionLoss,
  queueManagerSummarizeFinishedJobs,
} from '@app/queue-manager/queue-load-snapshot/shared/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

const BUCKET_MS = 5 * 60_000;

/**
 * One load sweep: for every registered queue, measures the jobs finished since the queue's last
 * row and inserts one `QueueLoadSnapshot` row. The cursor is the last row, so after downtime the
 * next sweep writes a single row spanning the gap instead of inventing rows for it.
 */
@Injectable()
export class QueueManagerLoadSweepService {
  constructor(
    @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) private readonly queueNames: string[],
    @Inject(QUEUE_CONCURRENCY_TOKEN) private readonly concurrency: Record<string, number>,
    @Inject(QUEUE_RETENTION_TOKEN) private readonly retention: Record<string, QueueRetentionPolicy>,
    @Inject(QUEUE_LOAD_READER_PORT) private readonly reader: IQueueLoadReaderPort,
    private readonly findLastSnapshot: QueueManagerFindQueueLoadSnapshotService,
    private readonly createSnapshot: QueueManagerCreateQueueLoadSnapshotService,
  ) {}

  async main(now: Date = new Date()): Promise<void> {
    const bucketEnd = new Date(Math.floor(now.getTime() / BUCKET_MS) * BUCKET_MS);

    for (const queueName of this.queueNames) {
      await this.sweepQueue(queueName, bucketEnd);
    }
  }

  private async sweepQueue(queueName: string, bucketEnd: Date): Promise<void> {
    const last = await this.findLastSnapshot.main({
      where: { queueName: { eq: queueName } },
      order: [{ field: 'bucketStart', dir: 'desc' }],
    });

    const bucketStart = last ? new Date(last.bucketEnd) : new Date(bucketEnd.getTime() - BUCKET_MS);

    // A second sweep inside the same slot: the unique (queue, bucketStart) index would reject it.
    if (bucketEnd.getTime() <= bucketStart.getTime()) return;

    const measurement = await this.reader.measureQueueLoad(queueName, bucketStart, bucketEnd);
    const summary = queueManagerSummarizeFinishedJobs(measurement);
    const concurrency = this.concurrency[queueName];
    const slots = concurrency * measurement.workers;

    const payload: QueueManagerCreateQueueLoadSnapshotInput = {
      id: randomUUID(),
      queueName,
      bucketStart: bucketStart.toISOString(),
      bucketEnd: bucketEnd.toISOString(),
      ...summary,
      hasPossibleRetentionLoss: queueManagerHasPossibleRetentionLoss({
        completedJobs: summary.completedJobs,
        failedJobs: summary.failedJobs,
        missingJobHashes: measurement.missingJobHashes,
        bucketStart,
        bucketEnd,
        retention: this.retention[queueName] ?? {},
      }),
      waitingJobs: measurement.counts.waiting,
      prioritizedJobs: measurement.counts.prioritized,
      activeJobs: measurement.counts.active,
      delayedJobs: measurement.counts.delayed,
      waitingChildrenJobs: measurement.counts.waitingChildren,
      pausedJobs: measurement.counts.paused,
      retainedCompletedJobs: measurement.counts.completed,
      retainedFailedJobs: measurement.counts.failed,
      isPaused: measurement.isPaused,
      concurrency,
      workers: measurement.workers,
      slots,
      capacityMs: slots * (bucketEnd.getTime() - bucketStart.getTime()),
    };

    await this.createSnapshot.main(payload);
  }
}
