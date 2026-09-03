import { BillerTariff } from '@api/graphql';
import { BillerCreateTariffHandler, BillerGetTariffsHandler } from '@app/biller/tariff';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { BILLER_DEFAULT_TARIFFS } from './biller-tariff.seed';

/**
 * Boot-time seed of `BillerTariff` (design D11): creates the default tariffs ONLY when
 * the table holds no rows at all. From the first row onward the database is the only
 * source of truth — an operator's live edit during a demo must survive a restart, so
 * this never re-reads, re-creates or overwrites an existing row.
 *
 * Mechanism choice: emptiness is decided by the generated `get` handler returning an
 * empty array, not by `count` — `count` is excluded from every biller aggregate's
 * generated surface (design D12).
 */
@Injectable()
export class BillerTariffSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(BillerTariffSeeder.name);

  constructor(
    private readonly getTariffsHandler: BillerGetTariffsHandler,
    private readonly createTariffHandler: BillerCreateTariffHandler,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    let existingTariffs: BillerTariff[];
    try {
      existingTariffs = await this.getTariffsHandler.main();
    } catch (error) {
      // Seeding must never take the boot down; the defaults can still be created on the next boot.
      this.logger.error(`Could not verify the BillerTariff table before seeding: ${String(error)}`);

      return;
    }

    if (existingTariffs.length > 0) {
      return; // The database is the source of truth from the first row onward — never overwrite.
    }

    for (const tariff of BILLER_DEFAULT_TARIFFS) {
      try {
        await this.createTariffHandler.main(tariff);
        this.logger.log(`Seeded BillerTariff "${tariff.name}" (${tariff.id}).`);
      } catch (error) {
        this.logger.error(
          `Could not seed the BillerTariff "${tariff.name}" (${tariff.id}): ${String(error)}`,
        );
      }
    }
  }
}
