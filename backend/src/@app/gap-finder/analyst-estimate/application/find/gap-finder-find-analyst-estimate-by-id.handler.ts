/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import { GapFinderFindAnalystEstimateByIdService } from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAnalystEstimateByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindAnalystEstimateByIdService) {}

  @Format(GapFinderAnalystEstimateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate> {
    const analystEstimate = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!analystEstimate) {
      throw new NotFoundException(`GapFinderAnalystEstimate with id: ${id}, not found`);
    }

    return analystEstimate;
  }
}
