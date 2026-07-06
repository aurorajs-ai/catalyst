/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderCreateDecisionReviewInput, GapFinderDecisionReview } from '@api/graphql';
import { GapFinderCreateDecisionReviewHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decisionReview.create')
export class GapFinderCreateDecisionReviewResolver {
  constructor(private readonly handler: GapFinderCreateDecisionReviewHandler) {}

  @Mutation('gapFinderCreateDecisionReview')
  async main(
    @Args('payload') payload: GapFinderCreateDecisionReviewInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderDecisionReview> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
