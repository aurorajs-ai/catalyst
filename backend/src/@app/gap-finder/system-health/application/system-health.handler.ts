import { GapFinderStudyRunStatusEnum } from '@api/graphql';
import { GapFinderGetFxRatesHandler } from '@app/gap-finder/fx-rate';
import { GapFinderGetIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { buildCronStampKeys, STALE_RUN_MINUTES } from '@app/gap-finder/shared/services';
import { GapFinderGetSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { GapFinderGetStudyRunsHandler } from '@app/gap-finder/study-run';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG, type IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Inject, Injectable } from '@nestjs/common';
import {
  aggregateFxFreshness,
  aggregateQuarantine,
  aggregateRecentFailures,
  aggregateStuckRuns,
  buildCronHealthRows,
  CronHealthRow,
  CronStamp,
  FX_FRESHNESS_LOOKBACK_DAYS,
  FxFreshnessRow,
  GAP_FINDER_CRON_CATALOG,
  mapSourceRegistryRow,
  QuarantineSummary,
  RECENT_FAILURES_DAYS,
  RecentFailuresSummary,
  SourceHealthRow,
  StuckRun,
} from '../domain';

export interface SystemHealthPipeline {
  stuckRuns: StuckRun[];
  recentFailures: RecentFailuresSummary;
  quarantine: QuarantineSummary;
  fxFreshness: FxFreshnessRow[];
}

export interface SystemHealthResult {
  sources: SourceHealthRow[];
  crons: CronHealthRow[];
  pipeline: SystemHealthPipeline;
}

const NON_TERMINAL_STATUSES = [
  GapFinderStudyRunStatusEnum.QUEUED,
  GapFinderStudyRunStatusEnum.RUNNING,
];

/**
 * `gapFinderSystemHealth` (design D5, add-gap-finder-system-health): server-side aggregation of
 * sources + crons + pipeline health — NEVER calls a live source, reads state already persisted
 * (source_registry healthchecks, cron key-value stamps, study_run/ingestion_quarantine/fx_rate).
 * `stuckRuns` imports the EXACT `STALE_RUN_MINUTES` the janitor sweeps by (single source of
 * truth, design D6) — the view can never disagree with what the janitor will do.
 */
@Injectable()
export class SystemHealthHandler {
  constructor(
    private readonly getSourceRegistriesHandler: GapFinderGetSourceRegistriesHandler,
    private readonly getStudyRunsHandler: GapFinderGetStudyRunsHandler,
    private readonly getIngestionQuarantinesHandler: GapFinderGetIngestionQuarantinesHandler,
    private readonly getFxRatesHandler: GapFinderGetFxRatesHandler,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  async main(handlerMeta?: HandlerMeta): Promise<SystemHealthResult> {
    const now = new Date();
    const recentFailuresCutoff = new Date(
      now.getTime() - RECENT_FAILURES_DAYS * 24 * 60 * 60_000,
    ).toISOString();
    const fxFreshnessCutoff = new Date(
      now.getTime() - FX_FRESHNESS_LOOKBACK_DAYS * 24 * 60 * 60_000,
    ).toISOString();

    const [sourceRows, nonTerminalRuns, failedRuns, quarantineRows, fxRateRows, stampsByJob] =
      await Promise.all([
        this.getSourceRegistriesHandler.main({}, undefined, handlerMeta),
        this.getStudyRunsHandler.main(
          { where: { status: { in: NON_TERMINAL_STATUSES } } },
          undefined,
          handlerMeta,
        ),
        // Bounded to the SAME window `aggregateRecentFailures` counts within (judgment-day fix
        // F8) — an unbounded `FAILED` read grows with the table forever; nothing outside the
        // window is ever surfaced anyway, so fetching it is pure waste.
        this.getStudyRunsHandler.main(
          {
            where: {
              status: { eq: GapFinderStudyRunStatusEnum.FAILED },
              finishedAt: { gte: recentFailuresCutoff },
            },
          },
          undefined,
          handlerMeta,
        ),
        this.getIngestionQuarantinesHandler.main(
          { where: { isResolved: { eq: false } } },
          undefined,
          handlerMeta,
        ),
        // Bounded to FX_FRESHNESS_LOOKBACK_DAYS (judgment-day fix F8) — `aggregateFxFreshness`
        // only needs the most recent row per pair; a pair with genuinely no row within the window
        // renders sin-dato (honest), never fabricated.
        this.getFxRatesHandler.main(
          { where: { ingestedAt: { gte: fxFreshnessCutoff } } },
          undefined,
          handlerMeta,
        ),
        this.readCronStamps(),
      ]);

    const sources = (sourceRows as any[]).map(mapSourceRegistryRow);
    const crons = buildCronHealthRows(GAP_FINDER_CRON_CATALOG, stampsByJob);

    const stuckRuns = aggregateStuckRuns(nonTerminalRuns as any[], STALE_RUN_MINUTES, now);
    const recentFailures = aggregateRecentFailures(failedRuns as any[], RECENT_FAILURES_DAYS, now);
    const quarantine = aggregateQuarantine(quarantineRows as any[]);
    const fxFreshness = aggregateFxFreshness(fxRateRows as any[]);

    return {
      sources,
      crons,
      pipeline: { stuckRuns, recentFailures, quarantine, fxFreshness },
    };
  }

  private async readCronStamps(): Promise<Map<string, CronStamp>> {
    const stampsByJob = new Map<string, CronStamp>();

    await Promise.all(
      GAP_FINDER_CRON_CATALOG.map(async (entry) => {
        const { lastRunAtKey, lastResultKey } = buildCronStampKeys(entry.job);
        const [lastRunAt, lastResult] = await Promise.all([
          this.keyValueConfig.getKeyValue(lastRunAtKey),
          this.keyValueConfig.getKeyValue(lastResultKey),
        ]);
        stampsByJob.set(entry.job, {
          lastRunAt: (lastRunAt as string | null) ?? null,
          lastResult: (lastResult as string | null) ?? null,
        });
      }),
    );

    return stampsByJob;
  }
}
