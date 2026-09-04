import { BillerTariff } from '@api/graphql';
import { BillerCreateTariffHandler, BillerGetTariffsHandler } from '@app/biller/tariff';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { BILLER_DEFAULT_TARIFFS } from './biller-tariff.seed';

/**
 * Boot-time seed of `BillerTariff` (design D11): creates each default tariff the table is
 * still missing, deciding row by row on the default's fixed id. From the first row onward
 * the database is the only source of truth for that row — an operator's live edit during a
 * demo must survive a restart, so this never re-reads, re-creates or overwrites a default
 * that already exists. Any other row present in the table (custom or a not-yet-seeded
 * default) never blocks the remaining defaults from being seeded on a later boot — this is
 * how the seeder self-heals a partially-seeded table.
 *
 * Mechanism choice: a single `get` reads every existing tariff up front — `count` is
 * excluded from every biller aggregate's generated surface (design D12) — and presence is
 * then decided per default against the fixed ids, keeping the boot at one query.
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

    const existingIds = new Set(existingTariffs.map((tariff) => tariff.id));

    for (const tariff of BILLER_DEFAULT_TARIFFS) {
      if (existingIds.has(tariff.id)) {
        continue; // This default already exists — the database is the source of truth, never overwrite.
      }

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
