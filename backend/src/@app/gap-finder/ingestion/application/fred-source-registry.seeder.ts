import { GapFinderSourceRegistryHealthEnum } from '@api/graphql';
import {
  GapFinderCreateSourceRegistryHandler,
  GapFinderFindSourceRegistryHandler,
} from '@app/gap-finder/source-registry';
import { CAPABILITY } from '@app/gap-finder/sources/infrastructure/ports';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Boot-time registration of the `fred` source in `sourceRegistry` (design D8, mirrors
 * `FmpSourceRegistrySeeder` 1:1). Idempotent find-or-create through the BC's own handlers — an
 * EXISTING row is never touched (an admin flipping `isActive` off must survive reboots). `health`
 * starts UNKNOWN: FR-36 runtime healthchecks are a Fase 2b non-goal, same deferral as `fmp`.
 */
@Injectable()
export class FredSourceRegistrySeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(FredSourceRegistrySeeder.name);

  constructor(
    private readonly findSourceRegistryHandler: GapFinderFindSourceRegistryHandler,
    private readonly createSourceRegistryHandler: GapFinderCreateSourceRegistryHandler,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.findSourceRegistryHandler.main({ where: { code: { eq: 'fred' } } });
      return; // Row exists — never clobber admin state.
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        this.logger.error(`Could not verify the fred sourceRegistry row: ${String(error)}`);
        return;
      }
    }

    try {
      await this.createSourceRegistryHandler.main({
        id: uuid(),
        code: 'fred',
        capabilities: [CAPABILITY.MACRO_SERIES],
        isActive: true,
        health: GapFinderSourceRegistryHealthEnum.UNKNOWN,
      });
      this.logger.log('Seeded sourceRegistry row for source "fred" (health UNKNOWN).');
    } catch (error) {
      this.logger.error(`Could not seed the fred sourceRegistry row: ${String(error)}`);
    }
  }
}
