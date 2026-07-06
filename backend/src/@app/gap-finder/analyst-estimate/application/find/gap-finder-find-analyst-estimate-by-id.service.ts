/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import { GapFinderDrizzleAnalystEstimateRepository } from '@app/gap-finder/analyst-estimate';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindAnalystEstimateByIdService {
  constructor(private readonly repository: GapFinderDrizzleAnalystEstimateRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
