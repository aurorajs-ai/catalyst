import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { DRIZZLE_CONNECTION, WithSystemContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { sql, type SQL } from 'drizzle-orm';

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY_RETENTION_DAYS = 'tools.assistant.conversationRetentionDays';

/** PostgreSQL advisory lock id reserved for this job; distinct from every other scheduler's. */
const CONVERSATION_RETENTION_LOCK_ID = 417692058;

/**
 * Minimal raw-SQL surface of the Drizzle connection: the advisory lock and the counted DELETE are
 * not expressible through the query builder. Structural so unit tests mock it without Postgres.
 */
interface RawSqlConnection {
  execute<TRow extends Record<string, unknown> = Record<string, unknown>>(
    query: SQL,
  ): Promise<{ rows: TRow[]; rowCount?: number | null }>;
  transaction<T>(callback: (tx: RawSqlConnection) => Promise<T>): Promise<T>;
}

/**
 * Daily purge of the assistant's stored turns. The `tools` module imports `ScheduleModule` without
 * `forRoot`: the single registration comes from `OAuthModule`, always installed with `tools`.
 */
@Injectable()
export class ToolsAssistantConversationRetentionService {
  private readonly logger = new Logger(ToolsAssistantConversationRetentionService.name);

  constructor(
    private readonly keyValueConfig: ToolsKeyValueConfigService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: RawSqlConnection,
  ) {}

  /**
   * Really deletes the turns older than `tools.assistant.conversationRetentionDays`. The key is
   * read on each run, before the transaction opens (a read inside it would need a second pool
   * connection while this one is held), so a change applies without a deploy. A missing or invalid
   * value deletes nothing: configuration declares the period, the framework does not pick one.
   * With several instances, `pg_try_advisory_xact_lock` lets one purge per run; the lock is released
   * on commit or rollback.
   *
   * @rule BR-TOOLS-ASSISTANT-CONVERSATION-001 — a stored turn is deleted once it is older than the
   * retention period configured in key-value; with no valid value nothing is deleted.
   */
  @Cron('0 4 * * *', { name: 'tools-assistant-conversation-retention', timeZone: 'UTC' })
  @WithSystemContext('tools.assistant-conversation-retention')
  async purge(): Promise<number | null> {
    const days = await this.keyValueConfig.getKeyValue(KEY_RETENTION_DAYS);

    if (typeof days !== 'number' || !Number.isFinite(days) || days < 0) {
      return null;
    }

    return this.db.transaction(async (tx) => {
      const lock = await tx.execute<{ acquired: boolean }>(
        sql`SELECT pg_try_advisory_xact_lock(${CONVERSATION_RETENTION_LOCK_ID}) AS acquired`,
      );

      if (!lock.rows[0]?.acquired) {
        this.logger.debug('Conversation retention skipped: another instance holds the lock.');
        return null;
      }

      const cutoff = new Date(Date.now() - days * DAY_MS).toISOString();
      const deleted =
        (
          await tx.execute(
            sql`DELETE FROM tools_assistant_conversation WHERE created_at < ${cutoff}`,
          )
        ).rowCount ?? 0;

      this.logger.log(`Conversation retention purge: ${deleted} turns deleted.`);

      return deleted;
    });
  }
}
