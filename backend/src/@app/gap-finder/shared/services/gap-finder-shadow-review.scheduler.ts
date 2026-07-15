import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG, type IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  GAP_FINDER_CRON_EXPRESSIONS,
  GAP_FINDER_CRON_STAMP_JOB,
  stampCronRun,
} from './gap-finder-cron-stamp';
import { GapFinderShadowReviewService } from './gap-finder-shadow-review.service';
import {
  GapFinderAdvisoryLockClient,
  GapFinderRawSqlConnection,
} from './gap-finder-surveillance.scheduler';

/**
 * PostgreSQL advisory lock ID reserved exclusively for GapFinderShadowReviewScheduler.
 *
 * Existing reserved IDs in this codebase: 982374871 (token-retention), 674519283
 * (northwind-stock-sync), 553214789 (gap-finder-surveillance). This one is NEW and distinct.
 */
const GAP_FINDER_SHADOW_REVIEW_LOCK_ID = 447829163;

/**
 * Weekly shadow-review cron (FR-24, design D1/D4 of add-gap-finder-postmortem-review): thin
 * `@Cron` wrapper — ALL business logic lives in `GapFinderShadowReviewService.run()` (ts-jest/ESM
 * decorator limitation, project convention). Runs Monday 07:00 UTC — deliberately a DIFFERENT
 * hour than the daily surveillance cron (06:00 UTC) so both crons never hit FMP at the same time.
 *
 * Gated by `GAP_FINDER_SHADOW_REVIEW_ENABLED` (enabled by DEFAULT — the shadow is a core feature;
 * silently defaulting to OFF would be dishonest. Set to `'false'` to disable in environments
 * without a live FMP connection, same convention as `GapFinderSurveillanceScheduler`).
 *
 * `ScheduleModule` (WITHOUT `forRoot`) is already imported by `gap-finder.module.ts` since V5 — do
 * NOT re-add `forRoot()` here (see `GapFinderSurveillanceScheduler`'s docblock for the same rule).
 */
@Injectable()
export class GapFinderShadowReviewScheduler {
  private readonly logger = new Logger(GapFinderShadowReviewScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: GapFinderRawSqlConnection,
    private readonly shadowReviewService: GapFinderShadowReviewService,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  @Cron(GAP_FINDER_CRON_EXPRESSIONS.SHADOW_REVIEW, {
    name: 'gap-finder-shadow-review',
    timeZone: 'UTC',
  })
  async run(): Promise<void> {
    if (process.env.GAP_FINDER_SHADOW_REVIEW_ENABLED === 'false') {
      this.logger.debug(
        'Gap-finder shadow review skipped: GAP_FINDER_SHADOW_REVIEW_ENABLED is "false".',
      );
      return;
    }

    const client: GapFinderAdvisoryLockClient = await this.db.$client.connect();
    let unlockError: Error | undefined;

    try {
      const lockResult = await client.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS acquired',
        [GAP_FINDER_SHADOW_REVIEW_LOCK_ID],
      );
      const acquired = lockResult.rows[0]?.acquired ?? false;

      if (!acquired) {
        this.logger.debug(
          'Gap-finder shadow review skipped: another instance holds the advisory lock.',
        );
        return;
      }

      let runError: unknown;
      try {
        const result = await this.shadowReviewService.run();
        const summary = `ok: ${result.computed} computed, ${result.skippedTickers} skipped tickers, ${result.skippedNotMatured} not matured, ${result.skippedAlreadyPresent} already present`;
        this.logger.log(
          `Gap-finder shadow review run: ${result.computed} computed, ${result.skippedTickers} tickers skipped, ${result.skippedNotMatured} horizons not matured, ${result.skippedAlreadyPresent} already present.`,
        );
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.SHADOW_REVIEW,
          summary,
          this.logger,
        );
      } catch (error) {
        runError = error;
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.SHADOW_REVIEW,
          `error: ${String(error)}`,
          this.logger,
        );
      }

      // Deliberately NOT inside a `finally` with its own throw (no-unsafe-finally, calque
      // `GapFinderSurveillanceScheduler`): an unlock failure must never silently replace `runError`.
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [GAP_FINDER_SHADOW_REVIEW_LOCK_ID]);
      } catch (error) {
        unlockError = error instanceof Error ? error : new Error(String(error));
      }

      if (runError !== undefined) {
        throw runError;
      }
      if (unlockError !== undefined) {
        throw unlockError;
      }
    } finally {
      client.release(unlockError);
    }
  }
}
