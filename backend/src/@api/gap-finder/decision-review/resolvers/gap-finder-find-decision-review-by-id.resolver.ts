/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import { GapFinderFindDecisionReviewByIdHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decisionReview.get')
export class GapFinderFindDecisionReviewByIdResolver {
  constructor(private readonly handler: GapFinderFindDecisionReviewByIdHandler) {}

  @Query('gapFinderFindDecisionReviewById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderDecisionReview> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
