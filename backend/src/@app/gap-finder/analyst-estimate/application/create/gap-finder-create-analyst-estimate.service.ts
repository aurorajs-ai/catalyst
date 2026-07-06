/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderCreateAnalystEstimateInput } from '@api/graphql';
import { GapFinderDrizzleAnalystEstimateRepository } from '@app/gap-finder/analyst-estimate';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateAnalystEstimateService {
  constructor(private readonly repository: GapFinderDrizzleAnalystEstimateRepository) {}

  async main(
    payload: GapFinderCreateAnalystEstimateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
