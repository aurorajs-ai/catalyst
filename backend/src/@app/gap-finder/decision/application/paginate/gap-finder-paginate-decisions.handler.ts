/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateDecisionsService } from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateDecisionsHandler {
  constructor(private readonly paginateService: GapFinderPaginateDecisionsService) {}

  @Format(GapFinderDecisionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
