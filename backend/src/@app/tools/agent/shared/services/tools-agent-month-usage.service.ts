// The files and not the module barrels: see the runner.
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gte, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** The tokens an agent spent in the current calendar month (UTC): what its limit is read against. */
@Injectable()
export class ToolsAgentMonthUsageService {
  constructor(@Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase) {}

  /**
   * Every run of the agent counts, whatever its major version, pinned or erased. A run counts in
   * the month it was created: a deferred one was asked for then, and nothing dates its answer.
   *
   * @rule BR-TOOLS-AGENT-008
   */
  async total(agentId: string): Promise<number> {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const [{ total }] = await this.db
      .select({
        // As bigint: the two int4 counters of one run can already exceed an int4.
        total:
          sql<number>`coalesce(sum(${toolsAgentRunTable.inputTokens}::bigint + ${toolsAgentRunTable.outputTokens}), 0)`.mapWith(
            Number,
          ),
      })
      .from(toolsAgentRunTable)
      .innerJoin(
        toolsAgentVersionTable,
        eq(toolsAgentVersionTable.id, toolsAgentRunTable.versionId),
      )
      .innerJoin(toolsAgentMajorTable, eq(toolsAgentMajorTable.id, toolsAgentVersionTable.majorId))
      .where(
        and(
          eq(toolsAgentMajorTable.agentId, agentId),
          gte(toolsAgentRunTable.createdAt, monthStart.toISOString()),
        ),
      );

    return total;
  }
}
