/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCreateDecisionInput, GapFinderDecision } from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decision.create')
export class GapFinderCreateDecisionResolver {
  constructor(private readonly handler: GapFinderCreateDecisionHandler) {}

  @Mutation('gapFinderCreateDecision')
  async main(
    @Args('payload') payload: GapFinderCreateDecisionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderDecision> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
