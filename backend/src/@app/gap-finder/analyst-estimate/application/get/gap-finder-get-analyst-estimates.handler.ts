/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import { GapFinderGetAnalystEstimatesService } from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetAnalystEstimatesHandler {
  constructor(private readonly getService: GapFinderGetAnalystEstimatesService) {}

  @Format(GapFinderAnalystEstimateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
