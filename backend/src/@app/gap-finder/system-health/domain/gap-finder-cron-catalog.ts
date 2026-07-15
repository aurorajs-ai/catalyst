import {
  GAP_FINDER_CRON_EXPRESSIONS,
  GAP_FINDER_CRON_STAMP_JOB,
} from '@app/gap-finder/shared/services';

export interface GapFinderCronCatalogEntry {
  /** Matches `GAP_FINDER_CRON_STAMP_JOB` — the job key the stamp keys are built from. */
  job: string;
  /** The literal `@Cron` expression — code is the source of truth, never duplicated in data. */
  cronExpression: string;
  /** Env var gating the cron (design: `!== 'false'` = enabled, matches every scheduler's gate). */
  envGate: string;
}

/**
 * In-code catalogue of every gap-finder backend-native cron (design D5, add-gap-finder-system-
 * health). This is the SOLE source of truth for "what crons exist" — a cron with no stamp yet
 * (never ran) still appears here with `lastStatus: 'unknown'` (sin-dato), never an absent row.
 * Telegram/n8n crons are infra-level (FR-37/38, out of scope) and are NOT listed here.
 */
export const GAP_FINDER_CRON_CATALOG: readonly GapFinderCronCatalogEntry[] = [
  {
    job: GAP_FINDER_CRON_STAMP_JOB.SURVEILLANCE,
    cronExpression: GAP_FINDER_CRON_EXPRESSIONS.SURVEILLANCE,
    envGate: 'GAP_FINDER_SURVEILLANCE_ENABLED',
  },
  {
    job: GAP_FINDER_CRON_STAMP_JOB.SHADOW_REVIEW,
    cronExpression: GAP_FINDER_CRON_EXPRESSIONS.SHADOW_REVIEW,
    envGate: 'GAP_FINDER_SHADOW_REVIEW_ENABLED',
  },
  {
    job: GAP_FINDER_CRON_STAMP_JOB.SOURCE_HEALTHCHECK,
    cronExpression: GAP_FINDER_CRON_EXPRESSIONS.SOURCE_HEALTHCHECK,
    envGate: 'GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED',
  },
  {
    job: GAP_FINDER_CRON_STAMP_JOB.STUDY_RUN_JANITOR,
    cronExpression: GAP_FINDER_CRON_EXPRESSIONS.STUDY_RUN_JANITOR,
    envGate: 'GAP_FINDER_STUDY_RUN_JANITOR_ENABLED',
  },
];

/** Recent-failures window for the pipeline-health row (design D5). */
export const RECENT_FAILURES_DAYS = 7;

/**
 * Lookback bound for the `fx_rate` read behind the FX-freshness card (judgment-day fix F8): the
 * unbounded `getFxRatesHandler.main({})` read grows with the table forever. `aggregateFxFreshness`
 * only needs the MOST RECENT row per pair, so a 90-day window is a pragmatic, generous bound — FX
 * rates are refreshed far more often than that in practice (design D8: a pair with genuinely no
 * row in the window renders sin-dato, which is the HONEST answer, not a fabricated one).
 */
export const FX_FRESHNESS_LOOKBACK_DAYS = 90;
