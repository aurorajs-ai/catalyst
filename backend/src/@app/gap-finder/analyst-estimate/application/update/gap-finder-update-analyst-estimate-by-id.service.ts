/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderUpdateAnalystEstimateByIdInput } from '@api/graphql';
import { GapFinderDrizzleAnalystEstimateRepository } from '@app/gap-finder/analyst-estimate';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateAnalystEstimateByIdService {
  constructor(private readonly repository: GapFinderDrizzleAnalystEstimateRepository) {}

  async main(
    payload: GapFinderUpdateAnalystEstimateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
