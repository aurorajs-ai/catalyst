import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG, type IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  GAP_FINDER_CRON_EXPRESSIONS,
  GAP_FINDER_CRON_STAMP_JOB,
  stampCronRun,
} from './gap-finder-cron-stamp';
import { GapFinderSourceHealthcheckService } from './gap-finder-source-healthcheck.service';
import {
  GapFinderAdvisoryLockClient,
  GapFinderRawSqlConnection,
} from './gap-finder-surveillance.scheduler';

/**
 * PostgreSQL advisory lock ID reserved exclusively for GapFinderSourceHealthcheckScheduler.
 *
 * Existing reserved IDs in this codebase: 982374871 (token-retention), 674519283
 * (northwind-stock-sync), 553214789 (gap-finder-surveillance), 447829163 (gap-finder-shadow-review).
 * This one is NEW and distinct.
 */
const GAP_FINDER_SOURCE_HEALTHCHECK_LOCK_ID = 318924756;

/**
 * Healthcheck cron (FR-36, design D2 of add-gap-finder-system-health): thin `@Cron` wrapper — ALL
 * business logic lives in `GapFinderSourceHealthcheckService.run()` (ts-jest/ESM decorator
 * limitation, project convention, calque `GapFinderSurveillanceScheduler`). Runs every 15 minutes
 * — continuous freshness without hammering the source quota (2 sources × 1 call × 4/h = 8 calls/h).
 *
 * Gated by `GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED` (enabled by DEFAULT; set to `'false'` to
 * disable in environments without a live FMP/FRED connection).
 *
 * `ScheduleModule` (WITHOUT `forRoot`) is already imported by `gap-finder.module.ts` since V5 — do
 * NOT re-add `forRoot()` here.
 */
@Injectable()
export class GapFinderSourceHealthcheckScheduler {
  private readonly logger = new Logger(GapFinderSourceHealthcheckScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: GapFinderRawSqlConnection,
    private readonly sourceHealthcheckService: GapFinderSourceHealthcheckService,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  @Cron(GAP_FINDER_CRON_EXPRESSIONS.SOURCE_HEALTHCHECK, {
    name: 'gap-finder-source-healthcheck',
    timeZone: 'UTC',
  })
  async run(): Promise<void> {
    if (process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED === 'false') {
      this.logger.debug(
        'Gap-finder source healthcheck skipped: GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED is "false".',
      );
      return;
    }

    const client: GapFinderAdvisoryLockClient = await this.db.$client.connect();
    let unlockError: Error | undefined;

    try {
      const lockResult = await client.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS acquired',
        [GAP_FINDER_SOURCE_HEALTHCHECK_LOCK_ID],
      );
      const acquired = lockResult.rows[0]?.acquired ?? false;

      if (!acquired) {
        this.logger.debug(
          'Gap-finder source healthcheck skipped: another instance holds the advisory lock.',
        );
        return;
      }

      let runError: unknown;
      try {
        const result = await this.sourceHealthcheckService.run();
        const summary = `ok: ${result.healthy} healthy, ${result.degraded} degraded, ${result.down} down`;
        this.logger.log(
          `Gap-finder source healthcheck run: ${result.probed} probed, ${result.healthy} healthy, ${result.degraded} degraded, ${result.down} down, ${result.skippedNoAdapter} skipped (no adapter).`,
        );
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.SOURCE_HEALTHCHECK,
          summary,
          this.logger,
        );
      } catch (error) {
        runError = error;
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.SOURCE_HEALTHCHECK,
          `error: ${String(error)}`,
          this.logger,
        );
      }

      // Deliberately NOT inside a `finally` with its own throw (no-unsafe-finally, calque
      // `GapFinderSurveillanceScheduler`): an unlock failure must never silently replace `runError`.
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [
          GAP_FINDER_SOURCE_HEALTHCHECK_LOCK_ID,
        ]);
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
