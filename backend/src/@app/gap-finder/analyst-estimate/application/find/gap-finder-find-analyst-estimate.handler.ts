/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import { GapFinderFindAnalystEstimateService } from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAnalystEstimateHandler {
  constructor(private readonly findService: GapFinderFindAnalystEstimateService) {}

  @Format(GapFinderAnalystEstimateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate> {
    const analystEstimate = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!analystEstimate) {
      throw new NotFoundException(`GapFinderAnalystEstimate not found`);
    }

    return analystEstimate;
  }
}
