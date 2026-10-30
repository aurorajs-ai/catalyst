import { QUEUE_REGISTRY_AGGREGATOR_TOKEN } from '@app/queue-manager/domain/ports/index.js';
import { QueueManagerGetQueueLoadSnapshotsService } from '@app/queue-manager/queue-load-snapshot/index.js';
import {
  QUEUE_LOAD_OCCUPANCY_ROWS,
  QUEUE_LOAD_STATE,
  queueManagerComputeLoadState,
  queueManagerComputeOccupancy,
  queueManagerComputePendingTrend,
  queueManagerComputeTimeToDrain,
  queueManagerPickWorstQueue,
  queueManagerSelectLatestLoadRows,
  type QueueLoadState,
} from '@app/queue-manager/queue-load-snapshot/shared/index.js';
import { Inject, Injectable } from '@nestjs/common';

/** The latest 12 rows measure the hour; the 13th is the reference of the pending trend. */
const ROWS_READ_PER_QUEUE = QUEUE_LOAD_OCCUPANCY_ROWS + 1;

export interface QueueManagerQueueLoad {
  queueName: string;
  /** End of the latest bucket; null for a queue without rows yet. */
  measuredAt: Date | null;
  /** Ratio of busy time over capacity in the last hour; null without rows or without workers. */
  occupancy: number | null;
  state: QueueLoadState | null;
  pending: number;
  isPendingGrowing: boolean;
  timeToDrainMs: number | null;
  slots: number;
  hasPossibleRetentionLoss: boolean;
}

export interface QueueManagerQueueLoadOverview {
  queues: QueueManagerQueueLoad[];
  /** The bottleneck queue, never an average. Null when no queue has a numeric occupancy. */
  worst: QueueManagerQueueLoad | null;
}

/** Current load of every registered queue, read from the latest snapshot rows. */
@Injectable()
export class QueueManagerGetQueueLoadService {
  constructor(
    @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) private readonly queueNames: string[],
    private readonly getSnapshots: QueueManagerGetQueueLoadSnapshotsService,
  ) {}

  async main(): Promise<QueueManagerQueueLoadOverview> {
    // Sequential: 9 parallel reads would take most of a 10-connection pool.
    const queues: QueueManagerQueueLoad[] = [];
    for (const name of this.queueNames) {
      queues.push(await this.loadOf(name));
    }

    return { queues, worst: queueManagerPickWorstQueue(queues) };
  }

  private async loadOf(queueName: string): Promise<QueueManagerQueueLoad> {
    const rows = await this.getSnapshots.main({
      where: { queueName: { eq: queueName } },
      order: [{ field: 'bucketStart', dir: 'desc' }],
      limit: ROWS_READ_PER_QUEUE,
    });

    const [latest] = queueManagerSelectLatestLoadRows(rows, 1);
    const state = queueManagerComputeLoadState(rows);
    const trend = queueManagerComputePendingTrend(rows);
    if (!latest || !trend) {
      return {
        queueName,
        measuredAt: null,
        occupancy: null,
        state: null,
        pending: 0,
        isPendingGrowing: false,
        timeToDrainMs: null,
        slots: 0,
        hasPossibleRetentionLoss: false,
      };
    }

    return {
      queueName,
      // GraphQLISODateTime serializes a Date, not the string the repository returns.
      measuredAt: new Date(latest.bucketEnd),
      occupancy: state === QUEUE_LOAD_STATE.NO_WORKERS ? null : queueManagerComputeOccupancy(rows),
      state,
      pending: trend.pending,
      isPendingGrowing: trend.isPendingGrowing,
      timeToDrainMs: queueManagerComputeTimeToDrain(rows),
      slots: latest.slots,
      hasPossibleRetentionLoss: latest.hasPossibleRetentionLoss,
    };
  }
}
