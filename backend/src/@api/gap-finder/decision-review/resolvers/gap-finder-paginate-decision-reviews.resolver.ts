/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateDecisionReviewsHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decisionReview.get')
export class GapFinderPaginateDecisionReviewsResolver {
  constructor(private readonly handler: GapFinderPaginateDecisionReviewsHandler) {}

  @Query('gapFinderPaginateDecisionReviews')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
