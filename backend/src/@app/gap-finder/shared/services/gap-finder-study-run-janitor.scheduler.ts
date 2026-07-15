import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG, type IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  GAP_FINDER_CRON_EXPRESSIONS,
  GAP_FINDER_CRON_STAMP_JOB,
  stampCronRun,
} from './gap-finder-cron-stamp';
import { GapFinderStudyRunJanitorService } from './gap-finder-study-run-janitor.service';
import {
  GapFinderAdvisoryLockClient,
  GapFinderRawSqlConnection,
} from './gap-finder-surveillance.scheduler';

/**
 * PostgreSQL advisory lock ID reserved exclusively for GapFinderStudyRunJanitorScheduler.
 *
 * Existing reserved IDs in this codebase: 982374871 (token-retention), 674519283
 * (northwind-stock-sync), 553214789 (gap-finder-surveillance), 447829163 (gap-finder-shadow-review),
 * 318924756 (gap-finder-source-healthcheck). This one is NEW and distinct.
 */
const GAP_FINDER_STUDY_RUN_JANITOR_LOCK_ID = 265417839;

/**
 * Crash-recovery janitor cron (design D6 of add-gap-finder-system-health): thin `@Cron` wrapper —
 * ALL business logic lives in `GapFinderStudyRunJanitorService.run()` (ts-jest/ESM decorator
 * limitation, project convention, calque `GapFinderSurveillanceScheduler`). Runs every 15 minutes;
 * consumes NO external source budget (DB-only), so its cadence isn't tied to the FMP/FRED window.
 *
 * Gated by `GAP_FINDER_STUDY_RUN_JANITOR_ENABLED` (enabled by DEFAULT; set to `'false'` to
 * disable).
 *
 * `ScheduleModule` (WITHOUT `forRoot`) is already imported by `gap-finder.module.ts` since V5 — do
 * NOT re-add `forRoot()` here.
 */
@Injectable()
export class GapFinderStudyRunJanitorScheduler {
  private readonly logger = new Logger(GapFinderStudyRunJanitorScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: GapFinderRawSqlConnection,
    private readonly studyRunJanitorService: GapFinderStudyRunJanitorService,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  @Cron(GAP_FINDER_CRON_EXPRESSIONS.STUDY_RUN_JANITOR, {
    name: 'gap-finder-study-run-janitor',
    timeZone: 'UTC',
  })
  async run(): Promise<void> {
    if (process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED === 'false') {
      this.logger.debug(
        'Gap-finder study-run janitor skipped: GAP_FINDER_STUDY_RUN_JANITOR_ENABLED is "false".',
      );
      return;
    }

    const client: GapFinderAdvisoryLockClient = await this.db.$client.connect();
    let unlockError: Error | undefined;

    try {
      const lockResult = await client.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS acquired',
        [GAP_FINDER_STUDY_RUN_JANITOR_LOCK_ID],
      );
      const acquired = lockResult.rows[0]?.acquired ?? false;

      if (!acquired) {
        this.logger.debug(
          'Gap-finder study-run janitor skipped: another instance holds the advisory lock.',
        );
        return;
      }

      let runError: unknown;
      try {
        const result = await this.studyRunJanitorService.run();
        const summary = `ok: ${result.swept} swept`;
        this.logger.log(`Gap-finder study-run janitor run: ${result.swept} run(s) swept.`);
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.STUDY_RUN_JANITOR,
          summary,
          this.logger,
        );
      } catch (error) {
        runError = error;
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.STUDY_RUN_JANITOR,
          `error: ${String(error)}`,
          this.logger,
        );
      }

      // Deliberately NOT inside a `finally` with its own throw (no-unsafe-finally, calque
      // `GapFinderSurveillanceScheduler`): an unlock failure must never silently replace `runError`.
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [GAP_FINDER_STUDY_RUN_JANITOR_LOCK_ID]);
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
