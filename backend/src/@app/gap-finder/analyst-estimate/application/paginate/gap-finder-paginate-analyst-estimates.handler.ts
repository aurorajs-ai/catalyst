/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateAnalystEstimatesService } from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateAnalystEstimatesHandler {
  constructor(private readonly paginateService: GapFinderPaginateAnalystEstimatesService) {}

  @Format(GapFinderAnalystEstimateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
