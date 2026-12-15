import { DRIZZLE_CONNECTION, WithSystemContext } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { sql, type SQL } from 'drizzle-orm';

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY_RETENTION_DAYS = 'auditing.retentionDays';

export const AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE = 5000;

/** PostgreSQL advisory lock id reserved for this job; distinct from every other scheduler's. */
const DATA_CHANGE_RETENTION_LOCK_ID = 417692061;

/**
 * Minimal raw-SQL surface of the Drizzle connection: the advisory lock and the batched DELETE are
 * not expressible through the query builder. Structural so unit tests mock it without Postgres.
 */
interface RawSqlConnection {
  execute<TRow extends Record<string, unknown> = Record<string, unknown>>(
    query: SQL,
  ): Promise<{ rows: TRow[]; rowCount?: number | null }>;
  transaction<T>(callback: (tx: RawSqlConnection) => Promise<T>): Promise<T>;
}

/**
 * Daily purge of the data-change audit log. The repository's `delete` is not used: it returns the
 * deleted rows, which would load the whole expired backlog. `AUDITING_ENABLED=false` does not stop
 * it: the purge never depends on the writer.
 */
@Injectable()
export class AuditingDataChangeRetentionService {
  private readonly logger = new Logger(AuditingDataChangeRetentionService.name);

  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
    @Inject(DRIZZLE_CONNECTION) private readonly db: RawSqlConnection,
  ) {}

  /**
   * Really deletes the records older than `auditing.retentionDays`, in batches. The key is read on
   * each run before any transaction opens (a read inside it would need a second pool connection
   * while this one is held). A missing or invalid value deletes nothing: configuration declares the
   * period, the framework does not pick one. Each batch is its own transaction holding
   * `pg_try_advisory_xact_lock`, so with several instances one purges per batch.
   *
   * Mirrors `BR-TOOLS-ASSISTANT-CONVERSATION-001` (a record older than the configured period is
   * deleted; with no valid value nothing is deleted); here a valid value is an integer of 1 or
   * more, because a zero-day retention would empty the audit log.
   *
   * @returns the rows deleted, or `null` when the retention value is not valid.
   */
  @Cron('0 4 * * *', { name: 'auditing-data-change-retention', timeZone: 'UTC' })
  @WithSystemContext('auditing.data-change-retention')
  async purge(): Promise<number | null> {
    const days = await this.keyValueConfig.getKeyValue(KEY_RETENTION_DAYS);

    if (typeof days !== 'number' || !Number.isInteger(days) || days < 1) {
      this.logger.warn(
        `Data-change purge skipped: key-value '${KEY_RETENTION_DAYS}' must be an integer of 1 or more.`,
      );
      return null;
    }

    const cutoff = new Date(Date.now() - days * DAY_MS).toISOString();
    let total = 0;

    for (;;) {
      const deleted = await this.purgeBatch(cutoff);

      if (deleted === null) break;
      total += deleted;
      if (deleted < AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE) break;
    }

    this.logger.log(`Data-change retention purge: ${total} records deleted.`);

    return total;
  }

  /** One short transaction per batch; `null` when another instance holds the lock. */
  private purgeBatch(cutoff: string): Promise<number | null> {
    return this.db.transaction(async (tx) => {
      const lock = await tx.execute<{ acquired: boolean }>(
        sql`SELECT pg_try_advisory_xact_lock(${DATA_CHANGE_RETENTION_LOCK_ID}) AS acquired`,
      );

      if (!lock.rows[0]?.acquired) {
        this.logger.debug('Data-change retention skipped: another instance holds the lock.');
        return null;
      }

      const result = await tx.execute(
        sql`DELETE FROM auditing_data_change WHERE id IN (
          SELECT id FROM auditing_data_change WHERE created_at < ${cutoff}
          ORDER BY created_at LIMIT ${AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE}
        )`,
      );

      return result.rowCount ?? 0;
    });
  }
}
