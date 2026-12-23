/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgentUsageFigures, ToolsAgentVersionFigures } from '@api/graphql.js';
// The files and not the module barrels: see the runner.
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import { toolsAgentNotFound, toolsAgentUsagePeriodInvalid } from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { ToolsAgentMonthUsageService } from '@app/tools/agent/shared/services/tools-agent-month-usage.service.js';
import { DRIZZLE_CONNECTION, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gte, lt, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** Figures only, never content: this permission is weaker than the one that reads the runs. */
@Injectable()
export class ToolsGetUsageAgentHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly repository: ToolsDrizzleAgentRepository,
    private readonly monthUsageService: ToolsAgentMonthUsageService,
  ) {}

  /** The runs of the period, from `from` up to but not including `to`, and the current month. */
  async main(
    id: string,
    from: Date | string,
    to: Date | string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentUsageFigures> {
    const start = new Date(from ?? NaN);
    const end = new Date(to ?? NaN);
    // False too when either date cannot be read.
    if (!(start < end)) throw toolsAgentUsagePeriodInvalid();

    const agent = await this.repository.findById(id, { constraint, handlerMeta });
    if (!agent) throw toolsAgentNotFound(id);

    const [versions, monthTokens] = await Promise.all([
      this.versionFigures(id, start, end),
      this.monthUsageService.total(id),
    ]);
    const monthlyTokenLimit = agent.monthlyTokenLimit ?? null;

    return {
      versions,
      monthTokens,
      monthlyTokenLimit,
      isLimitReached: monthlyTokenLimit !== null && monthTokens >= monthlyTokenLimit,
    };
  }

  // One query over the index of the runs by version and date.
  private async versionFigures(
    agentId: string,
    start: Date,
    end: Date,
  ): Promise<ToolsAgentVersionFigures[]> {
    const run = toolsAgentRunTable;
    const version = toolsAgentVersionTable;
    const major = toolsAgentMajorTable;
    // Null durations do not enter a percentile; a version with none has no percentile.
    const percentile = (fraction: string) =>
      sql<
        number | null
      >`round(percentile_cont(${sql.raw(fraction)}) within group (order by ${run.durationMs}))`.mapWith(
        Number,
      );

    return this.db
      .select({
        versionId: version.id,
        version: sql<string>`${major.number} || '.' || ${version.minor}`,
        runs: sql<number>`count(*)`.mapWith(Number),
        failures: sql<number>`count(*) filter (where ${run.status} = 'FAILED')`.mapWith(Number),
        medianDurationMs: percentile('0.5'),
        p95DurationMs: percentile('0.95'),
        inputTokens: sql<number>`sum(${run.inputTokens})`.mapWith(Number),
        outputTokens: sql<number>`sum(${run.outputTokens})`.mapWith(Number),
      })
      .from(run)
      .innerJoin(version, eq(version.id, run.versionId))
      .innerJoin(major, eq(major.id, version.majorId))
      .where(
        and(
          eq(major.agentId, agentId),
          gte(run.createdAt, start.toISOString()),
          lt(run.createdAt, end.toISOString()),
        ),
      )
      .groupBy(version.id, major.number, version.minor)
      .orderBy(asc(major.number), asc(version.minor));
  }
}
