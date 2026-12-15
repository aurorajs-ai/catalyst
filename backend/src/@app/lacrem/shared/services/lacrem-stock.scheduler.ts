import { DRIZZLE_CONNECTION, WithSystemContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { LacremShipmentSyncService } from './lacrem-shipment-sync.service.js';

/**
 * PostgreSQL advisory lock ID reserved exclusively for LacremStockScheduler.
 *
 * If more distributed crons are added in the future, centralize them in a
 * `@aurora/modules/scheduling/advisory-locks.ts` registry.
 */
const LACREM_STOCK_SYNC_LOCK_ID = 674519283;

/**
 * Minimal `pg.PoolClient`-shaped surface the scheduler needs from a dedicated,
 * checked-out connection. Kept structural (not `import('pg').PoolClient`) so
 * unit tests mock it without a live Postgres.
 */
export interface LacremAdvisoryLockClient {
  query<TRow extends Record<string, unknown> = Record<string, unknown>>(
    queryText: string,
    params?: unknown[],
  ): Promise<{ rows: TRow[] }>;
  release(err?: Error | boolean): void;
}

/**
 * Minimal surface this scheduler needs from the Drizzle connection (design
 * D3c): `$client` mirrors Drizzle's own escape hatch to the underlying
 * `pg.Pool` (see `DrizzleConfigModule.forRoot`, which builds the instance via
 * `drizzle({ client: pool, ... })` — `pool` is exposed back at `db.$client`).
 * `connect()` checks out a DEDICATED client so the advisory lock can be
 * SESSION-scoped instead of transaction-scoped (see `run()` below for why).
 */
export interface LacremRawSqlConnection {
  $client: {
    connect(): Promise<LacremAdvisoryLockClient>;
  };
}

/**
 * Scheduled entry-point for the Lacrem stock-sync pipeline.
 *
 * Responsibilities of this class (all business logic lives in LacremShipmentSyncService):
 *  1. Gate execution by the `LACREM_SCHEDULER_ENABLED` env var — skips when not 'true'.
 *  2. Acquire a SESSION-level PostgreSQL advisory lock (`pg_try_advisory_lock`,
 *     NOT the `_xact_` transaction-scoped variant) on a DEDICATED client checked
 *     out from the pool, so only ONE instance executes per tick in a
 *     multi-replica deploy.
 *  3. Delegate to `LacremShipmentSyncService.syncStock()` while holding that
 *     lock — `syncStock()` runs ~45 min (3 retries x 15 min backoff), so it
 *     deliberately runs OUTSIDE any Postgres transaction. Wrapping it in a
 *     transaction (as this scheduler used to) would hold the underlying
 *     connection idle-in-transaction for ~45 min: a connection-pool
 *     exhaustion / replication-lag / vacuum-bloat risk that defeats the point
 *     of using an advisory lock for non-transactional work.
 *  4. Always `pg_advisory_unlock` + release the dedicated client back to the
 *     pool in a `finally`, even if `syncStock()` throws.
 *
 * The @Cron decorator and the advisory-lock boilerplate intentionally live here and
 * NOT in LacremShipmentSyncService so that service remains unit-testable without a
 * real database connection or a booted NestJS application.
 *
 * Schedule: configurable via `LACREM_SCHEDULER_CRON` (default 07:00 UTC every day).
 */
@Injectable()
export class LacremStockScheduler {
  private readonly logger = new Logger(LacremStockScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: LacremRawSqlConnection,
    private readonly syncService: LacremShipmentSyncService,
  ) {}

  @Cron(process.env.LACREM_SCHEDULER_CRON ?? '0 7 * * *', {
    name: 'lacrem-stock-sync',
    timeZone: 'UTC',
  })
  @WithSystemContext('lacrem.stock-sync')
  async run(): Promise<void> {
    if (process.env.LACREM_SCHEDULER_ENABLED !== 'true') {
      this.logger.debug('Lacrem stock sync skipped: LACREM_SCHEDULER_ENABLED is not "true".');
      return;
    }

    const client = await this.db.$client.connect();
    let unlockError: Error | undefined;
    try {
      const lockResult = await client.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS acquired',
        [LACREM_STOCK_SYNC_LOCK_ID],
      );
      const acquired = lockResult.rows[0]?.acquired ?? false;

      if (!acquired) {
        this.logger.debug('Lacrem stock sync skipped: another instance holds the advisory lock.');
        return;
      }

      let syncError: unknown;
      try {
        await this.syncService.syncStock();
      } catch (err) {
        syncError = err;
      }

      // Always attempt to release the SESSION-level lock, even if syncStock() threw.
      // Deliberately NOT inside a `finally` with its own throw (no-unsafe-finally):
      // that would let an unlock failure silently REPLACE the original syncStock
      // error instead of surfacing both — syncError always takes priority below.
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [LACREM_STOCK_SYNC_LOCK_ID]);
      } catch (err) {
        // The unlock query itself failed — this session may still hold the
        // advisory lock. Record the error so the outer `finally` destroys the
        // connection instead of returning it to the pool: a pooled client that
        // silently still holds the lock would make every other instance see
        // "locked" forever.
        unlockError = err instanceof Error ? err : new Error(String(err));
      }

      if (syncError !== undefined) {
        throw syncError;
      }
      if (unlockError !== undefined) {
        throw unlockError;
      }
    } finally {
      client.release(unlockError);
    }
  }
}
