/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCreateDecisionInput } from '@api/graphql';
import { GapFinderCreateDecisionsHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decision.create')
export class GapFinderCreateDecisionsResolver {
  constructor(private readonly handler: GapFinderCreateDecisionsHandler) {}

  @Mutation('gapFinderCreateDecisions')
  async main(
    @Args('payload') payload: GapFinderCreateDecisionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
