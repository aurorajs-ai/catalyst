/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import { GapFinderDeleteDecisionReviewsHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decisionReview.delete')
export class GapFinderDeleteDecisionReviewsResolver {
  constructor(private readonly handler: GapFinderDeleteDecisionReviewsHandler) {}

  @Mutation('gapFinderDeleteDecisionReviews')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderDecisionReview[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
