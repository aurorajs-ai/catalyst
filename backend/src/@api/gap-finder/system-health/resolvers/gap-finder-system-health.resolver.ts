import {
  GapFinderCronHealth as GapFinderCronHealthGraphql,
  GapFinderFxFreshness as GapFinderFxFreshnessGraphql,
  GapFinderPipelineHealth as GapFinderPipelineHealthGraphql,
  GapFinderQuarantineHealth as GapFinderQuarantineHealthGraphql,
  GapFinderRecentFailures as GapFinderRecentFailuresGraphql,
  GapFinderSourceHealth as GapFinderSourceHealthGraphql,
  GapFinderStudyRunCurrentStepEnum,
  GapFinderStudyRunStatusEnum,
  GapFinderStuckStudyRun as GapFinderStuckStudyRunGraphql,
  GapFinderSystemHealth as GapFinderSystemHealthGraphql,
} from '@api/graphql';
import {
  CronHealthRow,
  FxFreshnessRow,
  QuarantineSummary,
  RecentFailuresSummary,
  SourceHealthRow,
  StuckRun,
  SystemHealthHandler,
  SystemHealthPipeline,
  SystemHealthResult,
} from '@app/gap-finder/system-health';
import { Auth } from '@aurora/decorators';
import { HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderSystemHealth` (design D5, HR-FLOWS-001). All aggregation
 * lives in `SystemHealthHandler.main`; `mapSystemHealth` below only maps plain string-literal
 * enums onto the GraphQL SDL's nominal enum types.
 */
@Resolver()
@Auth('gapFinder.health.access')
export class GapFinderSystemHealthResolver {
  constructor(private readonly handler: SystemHealthHandler) {}

  @Query('gapFinderSystemHealth')
  async main(@Timezone() timezone?: string): Promise<GapFinderSystemHealthGraphql> {
    const handlerMeta: HandlerMeta = { timezone };

    const result = await this.handler.main(handlerMeta);

    return mapSystemHealth(result);
  }
}

function mapSource(row: SourceHealthRow): GapFinderSourceHealthGraphql {
  return {
    code: row.code,
    isActive: row.isActive,
    health: row.health as GapFinderSourceHealthGraphql['health'],
    lastHealthcheck: row.lastHealthcheck,
    lastLatencyMs: row.lastLatencyMs,
    capabilities: row.capabilities,
  };
}

function mapCron(row: CronHealthRow): GapFinderCronHealthGraphql {
  return {
    job: row.job,
    cronExpression: row.cronExpression,
    enabled: row.enabled,
    lastRunAt: row.lastRunAt,
    lastResult: row.lastResult,
    lastStatus: row.lastStatus,
  };
}

function mapStuckRun(run: StuckRun): GapFinderStuckStudyRunGraphql {
  return {
    id: run.id,
    ticker: run.ticker,
    status: GapFinderStudyRunStatusEnum[run.status as keyof typeof GapFinderStudyRunStatusEnum],
    currentStep: run.currentStep
      ? GapFinderStudyRunCurrentStepEnum[
          run.currentStep as keyof typeof GapFinderStudyRunCurrentStepEnum
        ]
      : null,
    updatedAt: run.updatedAt,
  };
}

function mapRecentFailures(summary: RecentFailuresSummary): GapFinderRecentFailuresGraphql {
  return { count: summary.count, lastError: summary.lastError };
}

function mapQuarantine(summary: QuarantineSummary): GapFinderQuarantineHealthGraphql {
  return { total: summary.total, groups: summary.groups };
}

function mapFxFreshness(row: FxFreshnessRow): GapFinderFxFreshnessGraphql {
  return { pair: row.pair, rateDate: row.rateDate, ingestedAt: row.ingestedAt };
}

function mapPipeline(pipeline: SystemHealthPipeline): GapFinderPipelineHealthGraphql {
  return {
    stuckRuns: pipeline.stuckRuns.map(mapStuckRun),
    recentFailures: mapRecentFailures(pipeline.recentFailures),
    quarantine: mapQuarantine(pipeline.quarantine),
    fxFreshness: pipeline.fxFreshness.map(mapFxFreshness),
  };
}

export function mapSystemHealth(result: SystemHealthResult): GapFinderSystemHealthGraphql {
  return {
    sources: result.sources.map(mapSource),
    crons: result.crons.map(mapCron),
    pipeline: mapPipeline(result.pipeline),
  };
}
