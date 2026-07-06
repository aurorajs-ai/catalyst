/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision, GapFinderUpdateDecisionByIdInput } from '@api/graphql';
import { GapFinderUpdateDecisionByIdHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decision.update')
export class GapFinderUpdateDecisionByIdResolver {
  constructor(private readonly handler: GapFinderUpdateDecisionByIdHandler) {}

  @Mutation('gapFinderUpdateDecisionById')
  async main(
    @Args('payload') payload: GapFinderUpdateDecisionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderDecision> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
