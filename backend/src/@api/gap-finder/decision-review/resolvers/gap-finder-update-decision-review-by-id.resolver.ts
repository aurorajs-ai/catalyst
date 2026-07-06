/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview, GapFinderUpdateDecisionReviewByIdInput } from '@api/graphql';
import { GapFinderUpdateDecisionReviewByIdHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decisionReview.update')
export class GapFinderUpdateDecisionReviewByIdResolver {
  constructor(private readonly handler: GapFinderUpdateDecisionReviewByIdHandler) {}

  @Mutation('gapFinderUpdateDecisionReviewById')
  async main(
    @Args('payload') payload: GapFinderUpdateDecisionReviewByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderDecisionReview> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
