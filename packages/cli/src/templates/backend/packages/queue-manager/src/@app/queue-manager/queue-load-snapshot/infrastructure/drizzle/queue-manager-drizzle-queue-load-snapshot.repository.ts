/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import {
  QueueManagerCreateQueueLoadSnapshotInput,
  QueueManagerQueueLoadSnapshot,
  QueueManagerUpdateQueueLoadSnapshotByIdInput,
  QueueManagerUpdateQueueLoadSnapshotsInput,
} from '@api/graphql.js';
import { queueManagerQueueLoadSnapshotTable } from '@app/queue-manager/queue-load-snapshot/infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';

/** The raw-SQL slice of the injected connection, which `DrizzleDatabaseLike` does not declare. */
interface QueueLoadRawSqlConnection {
  execute<TRow extends Record<string, unknown>>(query: SQL): Promise<{ rows: TRow[] }>;
}

export const QUEUE_LOAD_HISTORY_RESOLUTION = {
  HOUR: 'HOUR',
  DAY: 'DAY',
} as const;

export type QueueLoadHistoryResolution =
  (typeof QUEUE_LOAD_HISTORY_RESOLUTION)[keyof typeof QUEUE_LOAD_HISTORY_RESOLUTION];

export interface QueueLoadHistoryQuery {
  /** Instant the window is counted back from; it is the current period of the window. */
  now: Date;
  /** Window length in days: whole hours (HOUR) or whole local days (DAY), never a partial one. */
  days: number;
  resolution: QueueLoadHistoryResolution;
  /** IANA zone that draws the day boundary of the DAY resolution. */
  timezone: string;
}

export interface QueueLoadHistoryRow {
  queueName: string;
  /** Start of the hour (HOUR) or of the local day (DAY), ISO 8601. */
  at: string;
  /** Null when the period had no capacity to divide by. */
  occupancy: number | null;
}

type QueueLoadHistoryRawRow = {
  queue_name: string;
  at: Date;
  occupancy: number | null;
};

@Injectable()
export class QueueManagerDrizzleQueueLoadSnapshotRepository extends DrizzleCatalystRepository<
  typeof queueManagerQueueLoadSnapshotTable.$inferSelect,
  QueueManagerQueueLoadSnapshot,
  QueueManagerCreateQueueLoadSnapshotInput,
  QueueManagerUpdateQueueLoadSnapshotByIdInput,
  QueueManagerUpdateQueueLoadSnapshotsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike & QueueLoadRawSqlConnection,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = queueManagerQueueLoadSnapshotTable;
    this.queryKey = 'queueManagerQueueLoadSnapshot';
    this.aggregateName = 'QueueManagerQueueLoadSnapshot';
  }

  /**
   * Occupancy per queue and period, rolled up in SQL: the hourly point is busy time over capacity
   * of the rows of that hour, and the daily point is the PEAK hourly point of the local day
   * (a max of ratios, not a ratio of sums, so a busy hour is never diluted). A period without
   * rows yields no point. Every input is a bound parameter.
   *
   * The window is aligned to whole periods so a range never returns a partial first period: HOUR
   * starts at the current hour minus (days x 24 - 1) hours, DAY at the local midnight of the
   * current day minus (days - 1) days. The day arithmetic runs on the local timestamp and
   * converts back, so a 23 or 25 hour day (DST) does not shift the start.
   *
   * Manually maintained.
   */
  async getOccupancyHistory(query: QueueLoadHistoryQuery): Promise<QueueLoadHistoryRow[]> {
    const timezone = query.timezone;
    const windowStart =
      query.resolution === QUEUE_LOAD_HISTORY_RESOLUTION.HOUR
        ? sql`date_trunc('hour', ${query.now.toISOString()}::timestamptz)
              - ${query.days * 24 - 1}::int * interval '1 hour'`
        : sql`(date_trunc('day', ${query.now.toISOString()}::timestamptz, ${timezone}::text)
                 AT TIME ZONE ${timezone}::text
               - ${query.days - 1}::int * interval '1 day') AT TIME ZONE ${timezone}::text`;

    const hourly = sql`
      SELECT queue_name,
             date_trunc('hour', bucket_start) AS at,
             sum(completed_busy_ms + failed_busy_ms)::float8 / nullif(sum(capacity_ms), 0) AS occupancy
        FROM queue_manager_queue_load_snapshot
       WHERE bucket_start >= ${windowStart}
       GROUP BY queue_name, date_trunc('hour', bucket_start)`;

    const statement =
      query.resolution === QUEUE_LOAD_HISTORY_RESOLUTION.HOUR
        ? sql`${hourly} ORDER BY queue_name, at`
        : sql`
      SELECT queue_name,
             date_trunc('day', at, ${query.timezone}::text) AS at,
             max(occupancy) AS occupancy
        FROM (${hourly}) AS hourly
       GROUP BY 1, 2
       ORDER BY 1, 2`;

    const { rows } = await this.db.execute<QueueLoadHistoryRawRow>(statement);

    return rows.map((row) => ({
      queueName: row.queue_name,
      at: new Date(row.at).toISOString(),
      occupancy: row.occupancy,
    }));
  }
}
