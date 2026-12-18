import {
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
const KEY_RETENTION_DAYS = 'auditing.httpCommunication.retentionDays';

/** PostgreSQL advisory lock id reserved for this job; distinct from every other scheduler's. */
export const HTTP_COMMUNICATION_RETENTION_LOCK_ID = 417692062;

/**
 * Daily purge of the HTTP communication log. Runs even with `HTTP_MONITORING_ENABLED=false`: the
 * purge never depends on the monitor, so records written before the switch are still removed.
 */
@Injectable()
export class AuditingHttpCommunicationRetentionService {
  private readonly logger = new Logger(AuditingHttpCommunicationRetentionService.name);

  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
    @Inject(DRIZZLE_CONNECTION) private readonly db: RawSqlConnection,
  ) {}

  /**
   * Really deletes the records older than `auditing.httpCommunication.retentionDays`, in batches.
   * The key is read on each run before any transaction opens (a read inside it would need a second
   * pool connection while this one is held). A missing or invalid value deletes nothing:
   * configuration declares the period, the framework does not pick one.
   *
   * Mirrors `BR-TOOLS-ASSISTANT-CONVERSATION-001` (a record older than the configured period is
   * deleted; with no valid value nothing is deleted) until the BR-AUDITING-HTTP-COMMUNICATION retention
   * rule is promoted after the archive; a valid value is an integer of 1 or more.
   *
   * @returns the rows deleted, or `null` when the retention value is not valid.
   */
  @Cron('30 4 * * *', { name: 'auditing-http-communication-retention', timeZone: 'UTC' })
  @WithSystemContext('auditing.http-communication-retention')
  async purge(): Promise<number | null> {
    const days = await this.keyValueConfig.getKeyValue(KEY_RETENTION_DAYS);

    if (typeof days !== 'number' || !Number.isInteger(days) || days < 1) {
      this.logger.warn(
        `HTTP communication purge skipped: key-value '${KEY_RETENTION_DAYS}' must be an integer of 1 or more.`,
      );
      return null;
    }

    const total = await purgeExpiredRecords(this.db, {
      table: 'auditing_http_communication',
      lockId: HTTP_COMMUNICATION_RETENTION_LOCK_ID,
      cutoff: new Date(Date.now() - days * DAY_MS).toISOString(),
      label: 'HTTP communication',
      logger: this.logger,
    });

    this.logger.log(`HTTP communication retention purge: ${total} records deleted.`);

    return total;
  }
}
