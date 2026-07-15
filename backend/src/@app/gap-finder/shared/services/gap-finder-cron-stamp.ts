import { ToolsKeyValueTypeEnum } from '@api/graphql';
import type { IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Logger } from '@nestjs/common';

/** Every gap-finder cron backend-native job that stamps its last run (design D4). */
export const GAP_FINDER_CRON_STAMP_JOB = {
  SURVEILLANCE: 'surveillance',
  SHADOW_REVIEW: 'shadowReview',
  SOURCE_HEALTHCHECK: 'sourceHealthcheck',
  STUDY_RUN_JANITOR: 'studyRunJanitor',
} as const;

export type GapFinderCronStampJob =
  (typeof GAP_FINDER_CRON_STAMP_JOB)[keyof typeof GAP_FINDER_CRON_STAMP_JOB];

/**
 * SINGLE source of truth for every gap-finder cron's literal expression (judgment-day fix F3):
 * BOTH the `@Cron(...)` decorator in each scheduler AND `GAP_FINDER_CRON_CATALOG` (system-health
 * view) import these SAME consts — a `@Cron` decorator argument must be a compile-time constant,
 * and a plain exported `const string` satisfies that, so there is no need to duplicate the literal
 * between "what actually runs" and "what the health view reports as running".
 * `gap-finder-cron-catalog.spec.ts` asserts the catalog's `cronExpression` rows equal these exact
 * consts — the drift guard.
 */
export const GAP_FINDER_CRON_EXPRESSIONS = {
  SURVEILLANCE: '0 6 * * *',
  SHADOW_REVIEW: '0 7 * * 1',
  SOURCE_HEALTHCHECK: '*/15 * * * *',
  STUDY_RUN_JANITOR: '*/15 * * * *',
} as const;

/**
 * Dot-notation key-value keys for a cron's last-run stamp (design D4). Longest
 * (`gapFinder.cron.sourceHealthcheck.lastResult`) is 43 chars, well under the 64-char limit.
 */
export function buildCronStampKeys(job: string): { lastRunAtKey: string; lastResultKey: string } {
  return {
    lastRunAtKey: `gapFinder.cron.${job}.lastRunAt`,
    lastResultKey: `gapFinder.cron.${job}.lastResult`,
  };
}

/**
 * Writes a cron's "last run" stamp (design D4, add-gap-finder-system-health): `lastRunAt`
 * (TIMESTAMP, now) + `lastResult` (STRING, the same one-line summary the scheduler already logs).
 * Called by EVERY gap-finder cron scheduler at the end of its run — success or controlled error —
 * so the system-health view never shows a stale/fabricated cell. A `setKeyValue` failure is
 * logged and swallowed: the stamp is observability, never allowed to abort the cron it describes.
 */
export async function stampCronRun(
  keyValueConfig: IToolsKeyValueConfig,
  job: string,
  resultSummary: string,
  logger: Logger,
): Promise<void> {
  const { lastRunAtKey, lastResultKey } = buildCronStampKeys(job);

  try {
    await keyValueConfig.setKeyValue(
      lastRunAtKey,
      new Date().toISOString(),
      ToolsKeyValueTypeEnum.TIMESTAMP,
    );
    await keyValueConfig.setKeyValue(lastResultKey, resultSummary, ToolsKeyValueTypeEnum.STRING);
  } catch (error) {
    logger.warn(`Gap-finder cron stamp: could not stamp job "${job}": ${String(error)}`);
  }
}
