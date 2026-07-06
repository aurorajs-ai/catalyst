/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderCreateFxRateInput } from '@api/graphql';
import { GapFinderDrizzleFxRateRepository } from '@app/gap-finder/fx-rate';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateFxRatesService {
  constructor(private readonly repository: GapFinderDrizzleFxRateRepository) {}

  async main(payload: GapFinderCreateFxRateInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
