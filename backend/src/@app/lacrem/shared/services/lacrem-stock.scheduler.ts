import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectConnection } from '@nestjs/sequelize';
import { QueryTypes, Sequelize } from 'sequelize';
import { LacremShipmentSyncService } from './lacrem-shipment-sync.service';

/**
 * PostgreSQL advisory lock ID reserved exclusively for LacremStockScheduler.
 *
 * If more distributed crons are added in the future, centralize them in a
 * `@aurora/modules/scheduling/advisory-locks.ts` registry.
 */
const LACREM_STOCK_SYNC_LOCK_ID = 674519283;

/**
 * Scheduled entry-point for the Lacrem stock-sync pipeline.
 *
 * Responsibilities of this class (all business logic lives in LacremShipmentSyncService):
 *  1. Gate execution by the `LACREM_SCHEDULER_ENABLED` env var — skips when not 'true'.
 *  2. Acquire a PostgreSQL advisory lock (`pg_try_advisory_xact_lock`) inside a
 *     `sequelize.transaction()` so only ONE instance executes per tick in a
 *     multi-replica deploy. The lock is released automatically on COMMIT/ROLLBACK,
 *     or on connection close if the process dies mid-run.
 *  3. Delegate to `LacremShipmentSyncService.syncStock()` once the lock is held.
 *
 * The @Cron decorator and the advisory-lock boilerplate intentionally live here and
 * NOT in LacremShipmentSyncService so that service remains unit-testable without a
 * real Sequelize connection (ts-jest / ESM decorator gotcha — see catalyst-backend-testing skill).
 *
 * Schedule: configurable via `LACREM_SCHEDULER_CRON` (default 07:00 UTC every day).
 */
@Injectable()
export class LacremStockScheduler {
  private readonly logger = new Logger(LacremStockScheduler.name);

  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    private readonly syncService: LacremShipmentSyncService,
  ) {}

  @Cron(process.env.LACREM_SCHEDULER_CRON ?? '0 7 * * *', {
    name: 'lacrem-stock-sync',
    timeZone: 'UTC',
  })
  async run(): Promise<void> {
    if (process.env.LACREM_SCHEDULER_ENABLED !== 'true') {
      this.logger.debug('Lacrem stock sync skipped: LACREM_SCHEDULER_ENABLED is not "true".');
      return;
    }

    await this.sequelize.transaction(async (transaction) => {
      const [{ acquired }] = await this.sequelize.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_xact_lock(:lockId) AS acquired',
        {
          type: QueryTypes.SELECT,
          replacements: { lockId: LACREM_STOCK_SYNC_LOCK_ID },
          transaction,
        },
      );

      if (!acquired) {
        this.logger.debug('Lacrem stock sync skipped: another instance holds the advisory lock.');
        return;
      }

      await this.syncService.syncStock();
    });
  }
}
