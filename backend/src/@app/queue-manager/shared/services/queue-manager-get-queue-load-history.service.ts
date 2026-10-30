import { QUEUE_REGISTRY_AGGREGATOR_TOKEN } from '@app/queue-manager/domain/ports/index.js';
import {
  QUEUE_LOAD_HISTORY_RESOLUTION,
  QueueManagerDrizzleQueueLoadSnapshotRepository,
  type QueueLoadHistoryResolution,
} from '@app/queue-manager/queue-load-snapshot/index.js';
import { Inject, Injectable } from '@nestjs/common';

const DAY_MS = 86_400_000;

/** Range to resolution lives here, not in the widget: 1 and 7 days are hourly, 15 and 30 are daily peaks. */
export const QUEUE_LOAD_HISTORY_RANGE = {
  DAY_1: { days: 1, resolution: QUEUE_LOAD_HISTORY_RESOLUTION.HOUR },
  DAYS_7: { days: 7, resolution: QUEUE_LOAD_HISTORY_RESOLUTION.HOUR },
  DAYS_15: { days: 15, resolution: QUEUE_LOAD_HISTORY_RESOLUTION.DAY },
  DAYS_30: { days: 30, resolution: QUEUE_LOAD_HISTORY_RESOLUTION.DAY },
} as const satisfies Record<string, { days: number; resolution: QueueLoadHistoryResolution }>;

export type QueueLoadHistoryRange = keyof typeof QUEUE_LOAD_HISTORY_RANGE;

export interface QueueManagerQueueLoadHistoryPoint {
  at: Date;
  occupancy: number | null;
}

export interface QueueManagerQueueLoadHistorySeries {
  queueName: string;
  points: QueueManagerQueueLoadHistoryPoint[];
}

/** Occupancy history of every registered queue for a requested range. */
@Injectable()
export class QueueManagerGetQueueLoadHistoryService {
  constructor(
    @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) private readonly queueNames: string[],
    private readonly repository: QueueManagerDrizzleQueueLoadSnapshotRepository,
  ) {}

  async main(
    range: QueueLoadHistoryRange,
    timezone: string,
    now: Date = new Date(),
  ): Promise<QueueManagerQueueLoadHistorySeries[]> {
    const { days, resolution } = QUEUE_LOAD_HISTORY_RANGE[range];

    const rows = await this.repository.getOccupancyHistory({
      from: new Date(now.getTime() - days * DAY_MS),
      resolution,
      timezone,
    });

    return this.queueNames.map((queueName) => ({
      queueName,
      points: rows
        .filter((row) => row.queueName === queueName)
        // GraphQLISODateTime serializes a Date, not the ISO string the repository returns.
        .map(({ at, occupancy }) => ({ at: new Date(at), occupancy })),
    }));
  }
}
