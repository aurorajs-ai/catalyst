import {
  AUDITING_PURGE_BATCH_SIZE,
  purgeExpiredRecords,
  type RawSqlConnection,
} from '@app/auditing/shared/functions/auditing-purge-expired.function.js';
import { DRIZZLE_CONNECTION, WithSystemContext } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY_RETENTION_DAYS = 'auditing.retentionDays';

export const AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE = AUDITING_PURGE_BATCH_SIZE;

/** PostgreSQL advisory lock id reserved for this job; distinct from every other scheduler's. */
export const DATA_CHANGE_RETENTION_LOCK_ID = 417692061;

/**
 * Daily purge of the data-change audit log. The repository's `delete` is not used: it returns the
 * deleted rows, which would load the whole expired backlog. `AUDITING_DATA_CHANGE_ENABLED=false`
 * does not stop it: the purge never depends on the writer.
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
    const total = await purgeExpiredRecords(this.db, {
      table: 'auditing_data_change',
      lockId: DATA_CHANGE_RETENTION_LOCK_ID,
      cutoff,
      label: 'Data-change',
      logger: this.logger,
    });

    this.logger.log(`Data-change retention purge: ${total} records deleted.`);

    return total;
  }
}
