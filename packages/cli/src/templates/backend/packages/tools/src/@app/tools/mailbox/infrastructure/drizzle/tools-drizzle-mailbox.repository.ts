/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsCreateMailboxInput,
  ToolsMailbox,
  ToolsUpdateMailboxByIdInput,
  ToolsUpdateMailboxesInput,
} from '@api/graphql.js';
import { toolsMailboxTable } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';

@Injectable()
export class ToolsDrizzleMailboxRepository extends DrizzleCatalystRepository<
  typeof toolsMailboxTable.$inferSelect,
  ToolsMailbox,
  ToolsCreateMailboxInput,
  ToolsUpdateMailboxByIdInput,
  ToolsUpdateMailboxesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsMailboxTable;
    this.queryKey = 'toolsMailbox';
    this.aggregateName = 'ToolsMailbox';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: ['inboundSecret', 'outboundSecret'],
    };
  }

  /**
   * Sets the inbound status to CONNECTION_ERROR in ONE conditional statement and answers whether
   * THIS call changed the row. The WHERE refuses a row already in that status, so among concurrent
   * reports from several jobs or processes exactly one gets `true`, with no lock.
   *
   * Manually maintained.
   *
   * @rule BR-TOOLS-MAILBOX-002
   */
  async markInboundCredentialsRejected(mailboxId: string): Promise<boolean> {
    const rows = await this.db
      .update(toolsMailboxTable)
      .set({ inboundStatus: 'CONNECTION_ERROR' })
      .where(
        and(
          eq(toolsMailboxTable.id, mailboxId),
          sql`${toolsMailboxTable.inboundStatus} IS DISTINCT FROM ${'CONNECTION_ERROR'}`,
        ),
      )
      .returning({ id: toolsMailboxTable.id });

    return rows.length > 0;
  }
}
