import { BillerBillingCycle } from '@api/graphql';
import { BillerCreateBillingCycleHandler, BillerGetBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { BILLER_DEFAULT_BILLING_CYCLES } from './biller-billing-cycle.seed';

/**
 * Boot-time seed of `BillerBillingCycle` (design D6): creates each default cycle the table is
 * still missing, deciding row by row on the default's fixed id. From the first row onward the
 * database is the only source of truth for that row — an operator's live edit must survive a
 * restart, so this never re-creates or overwrites a default that already exists. Any other row
 * present in the table (custom or a not-yet-seeded default) never blocks the remaining defaults
 * from being seeded on a later boot — this is how the seeder self-heals a partially-seeded
 * table. Follows the `BillerTariffSeeder` precedent (design D11 / `BR-BILLER-004`).
 */
@Injectable()
export class BillerBillingCycleSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(BillerBillingCycleSeeder.name);

  constructor(
    private readonly getBillingCyclesHandler: BillerGetBillingCyclesHandler,
    private readonly createBillingCycleHandler: BillerCreateBillingCycleHandler,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    let existingBillingCycles: BillerBillingCycle[];
    try {
      existingBillingCycles = await this.getBillingCyclesHandler.main();
    } catch (error) {
      // Seeding must never take the boot down; the defaults can still be created on the next boot.
      this.logger.error(
        `Could not verify the BillerBillingCycle table before seeding: ${String(error)}`,
      );

      return;
    }

    const existingIds = new Set(existingBillingCycles.map((billingCycle) => billingCycle.id));

    for (const billingCycle of BILLER_DEFAULT_BILLING_CYCLES) {
      if (existingIds.has(billingCycle.id)) {
        continue; // This default already exists — the database is the source of truth, never overwrite.
      }

      try {
        await this.createBillingCycleHandler.main(billingCycle);
        this.logger.log(`Seeded BillerBillingCycle "${billingCycle.name}" (${billingCycle.id}).`);
      } catch (error) {
        this.logger.error(
          `Could not seed the BillerBillingCycle "${billingCycle.name}" (${billingCycle.id}): ${String(error)}`,
        );
      }
    }
  }
}
