/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import { GapFinderFindDecisionReviewHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decisionReview.get')
export class GapFinderFindDecisionReviewResolver {
  constructor(private readonly handler: GapFinderFindDecisionReviewHandler) {}

  @Query('gapFinderFindDecisionReview')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderDecisionReview> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
