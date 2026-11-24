/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import {
  ToolsAssistantUsage,
  ToolsCreateAssistantUsageInput,
  ToolsUpdateAssistantUsageByIdInput,
  ToolsUpdateAssistantUsagesInput,
} from '@api/graphql.js';
import { toolsAssistantUsageTable } from '@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';

@Injectable()
export class ToolsDrizzleAssistantUsageRepository extends DrizzleCatalystRepository<
  typeof toolsAssistantUsageTable.$inferSelect,
  ToolsAssistantUsage,
  ToolsCreateAssistantUsageInput,
  ToolsUpdateAssistantUsageByIdInput,
  ToolsUpdateAssistantUsagesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsAssistantUsageTable;
    this.queryKey = 'toolsAssistantUsage';
    this.aggregateName = 'ToolsAssistantUsage';
  }

  // #region AI customizations — atomic token increment of the assistant ledger
  /**
   * Adds tokens to the entry of (account, period), creating it when the period has none.
   * One statement, resolved by the database: two concurrent calls are both added because each
   * adds to the stored value, never to a value read earlier (HR-PERSISTENCE-001).
   */
  async increment(usage: {
    accountId: string;
    accountUsername: string;
    period: string;
    inputTokens: number;
    outputTokens: number;
  }): Promise<void> {
    const now = new Date().toISOString();

    await this.db
      .insert(toolsAssistantUsageTable)
      .values({
        id: randomUUID(),
        accountId: usage.accountId,
        accountUsername: usage.accountUsername,
        period: usage.period,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [toolsAssistantUsageTable.accountId, toolsAssistantUsageTable.period],
        set: {
          accountUsername: sql`excluded.account_username`,
          inputTokens: sql`${toolsAssistantUsageTable.inputTokens} + excluded.input_tokens`,
          outputTokens: sql`${toolsAssistantUsageTable.outputTokens} + excluded.output_tokens`,
          updatedAt: now,
        },
      });
  }
  // #endregion
}
