import { GapFinderSourceRegistryHealthEnum } from '@api/graphql';
import {
  GapFinderCreateSourceRegistryHandler,
  GapFinderFindSourceRegistryHandler,
} from '@app/gap-finder/source-registry';
import { CAPABILITY } from '@app/gap-finder/sources/infrastructure/ports';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Boot-time registration of the `fmp` source in `sourceRegistry` (design D8).
 *
 * Mechanism choice, documented: the BC's generated `GapFinderSeeder` seeds IAM data through
 * `@bridges` write ports (cross-BC); `sourceRegistry` is BC-LOCAL data with no upsert
 * operation generated, so this seeder does an idempotent find-or-create through the BC's own
 * handlers instead. An EXISTING row is never touched — an admin flipping `isActive` off must
 * survive reboots. `health` starts UNKNOWN: FR-36 runtime healthchecks arrive in Fase 2b.
 */
@Injectable()
export class FmpSourceRegistrySeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(FmpSourceRegistrySeeder.name);

  constructor(
    private readonly findSourceRegistryHandler: GapFinderFindSourceRegistryHandler,
    private readonly createSourceRegistryHandler: GapFinderCreateSourceRegistryHandler,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.findSourceRegistryHandler.main({ where: { code: { eq: 'fmp' } } });
      return; // Row exists — never clobber admin state.
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        // Seeding must never take the boot down; the row can be created on the next boot.
        this.logger.error(`Could not verify the fmp sourceRegistry row: ${String(error)}`);
        return;
      }
    }

    try {
      await this.createSourceRegistryHandler.main({
        id: uuid(),
        code: 'fmp',
        capabilities: [
          CAPABILITY.FUNDAMENTALS,
          CAPABILITY.ESTIMATES,
          CAPABILITY.PEERS,
          CAPABILITY.PROFILE,
          // add-gap-finder-historical-price (Fase 3b-i): FmpHistoricalPriceAdapter also sources
          // under id "fmp" — the sourceRegistry row reflects the UNION across both classes.
          CAPABILITY.QUOTES,
        ],
        isActive: true,
        health: GapFinderSourceRegistryHealthEnum.UNKNOWN,
      });
      this.logger.log('Seeded sourceRegistry row for source "fmp" (health UNKNOWN).');
    } catch (error) {
      this.logger.error(`Could not seed the fmp sourceRegistry row: ${String(error)}`);
    }
  }
}
