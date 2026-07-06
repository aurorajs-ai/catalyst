/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateDecisionReviewsService } from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateDecisionReviewsHandler {
  constructor(private readonly paginateService: GapFinderPaginateDecisionReviewsService) {}

  @Format(GapFinderDecisionReviewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
