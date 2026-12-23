// The file and not the module barrel: its check-state handler reaches this service back.
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/**
 * Every write of the versions of a major runs in a transaction that first locks the major row, so
 * that numbering, editing, activating and deleting never interleave.
 */
@Injectable()
export class ToolsAgentVersionLockService {
  constructor(@Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase) {}

  async run<T>(majorId: string, work: (transaction: unknown) => Promise<T>): Promise<T> {
    return this.db.transaction(async (transaction) => {
      await transaction
        .select({ id: toolsAgentMajorTable.id })
        .from(toolsAgentMajorTable)
        .where(eq(toolsAgentMajorTable.id, majorId))
        .for('update');

      return work(transaction);
    });
  }
}
