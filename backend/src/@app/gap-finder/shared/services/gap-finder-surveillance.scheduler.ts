import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG, type IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  GAP_FINDER_CRON_EXPRESSIONS,
  GAP_FINDER_CRON_STAMP_JOB,
  stampCronRun,
} from './gap-finder-cron-stamp';
import { GapFinderSurveillanceService } from './gap-finder-surveillance.service';

/**
 * PostgreSQL advisory lock ID reserved exclusively for GapFinderSurveillanceScheduler.
 *
 * If more distributed crons are added in the future, centralize them in a
 * `@aurora/modules/scheduling/advisory-locks.ts` registry. Existing reserved IDs in this codebase:
 * 982374871 (token-retention), 674519283 (northwind-stock-sync).
 */
const GAP_FINDER_SURVEILLANCE_LOCK_ID = 553214789;

/**
 * Minimal `pg.PoolClient`-shaped surface the scheduler needs from a dedicated, checked-out
 * connection (calque `NorthwindAdvisoryLockClient`). Kept structural so unit tests mock it without a
 * live Postgres.
 */
export interface GapFinderAdvisoryLockClient {
  query<TRow extends Record<string, unknown> = Record<string, unknown>>(
    queryText: string,
    params?: unknown[],
  ): Promise<{ rows: TRow[] }>;
  release(err?: Error | boolean): void;
}

/**
 * Minimal surface this scheduler needs from the Drizzle connection (calque
 * `NorthwindRawSqlConnection`): `$client.connect()` checks out a DEDICATED client so the advisory
 * lock is SESSION-scoped, not transaction-scoped — the surveillance run makes several sequential
 * awaited reads/writes and is not meant to hold one Postgres transaction open throughout.
 */
export interface GapFinderRawSqlConnection {
  $client: {
    connect(): Promise<GapFinderAdvisoryLockClient>;
  };
}

/**
 * Daily watchlist-surveillance cron (FR-22, design D4): thin `@Cron` wrapper — ALL business logic
 * lives in `GapFinderSurveillanceService.run()` (ts-jest/ESM decorator limitation, project
 * convention). Gated by `GAP_FINDER_SURVEILLANCE_ENABLED` (enabled by DEFAULT — surveillance is a
 * core feature; silently defaulting to OFF would be dishonest. Set to `'false'` to disable in
 * environments without a live FMP connection).
 *
 * `ScheduleModule` (WITHOUT `forRoot`) is imported by `gap-finder.module.ts` — `forRoot()` is
 * already registered app-wide by `OAuthModule` (see `sap-event-mesh.scheduler.ts`'s docblock for
 * the same rule). Do NOT re-add `forRoot()` here.
 */
@Injectable()
export class GapFinderSurveillanceScheduler {
  private readonly logger = new Logger(GapFinderSurveillanceScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: GapFinderRawSqlConnection,
    private readonly surveillanceService: GapFinderSurveillanceService,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  @Cron(GAP_FINDER_CRON_EXPRESSIONS.SURVEILLANCE, {
    name: 'gap-finder-surveillance',
    timeZone: 'UTC',
  })
  async run(): Promise<void> {
    if (process.env.GAP_FINDER_SURVEILLANCE_ENABLED === 'false') {
      this.logger.debug(
        'Gap-finder surveillance skipped: GAP_FINDER_SURVEILLANCE_ENABLED is "false".',
      );
      return;
    }

    const client = await this.db.$client.connect();
    let unlockError: Error | undefined;

    try {
      const lockResult = await client.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS acquired',
        [GAP_FINDER_SURVEILLANCE_LOCK_ID],
      );
      const acquired = lockResult.rows[0]?.acquired ?? false;

      if (!acquired) {
        this.logger.debug(
          'Gap-finder surveillance skipped: another instance holds the advisory lock.',
        );
        return;
      }

      let runError: unknown;
      try {
        const result = await this.surveillanceService.run();
        const summary = `ok: ${result.alerted} alerted, ${result.stamped} stamped, ${result.skippedTickers} skipped`;
        this.logger.log(
          `Gap-finder surveillance run: ${result.alerted} alerted, ${result.stamped} killCriteria stamped, ${result.skippedTickers} tickers skipped.`,
        );
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.SURVEILLANCE,
          summary,
          this.logger,
        );
      } catch (error) {
        runError = error;
        await stampCronRun(
          this.keyValueConfig,
          GAP_FINDER_CRON_STAMP_JOB.SURVEILLANCE,
          `error: ${String(error)}`,
          this.logger,
        );
      }

      // Deliberately NOT inside a `finally` with its own throw (no-unsafe-finally, calque
      // `NorthwindStockScheduler`): an unlock failure must never silently replace `runError`.
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [GAP_FINDER_SURVEILLANCE_LOCK_ID]);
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
