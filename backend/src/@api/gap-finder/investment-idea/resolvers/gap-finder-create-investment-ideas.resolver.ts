/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderCreateInvestmentIdeaInput } from '@api/graphql';
import { GapFinderCreateInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.create')
export class GapFinderCreateInvestmentIdeasResolver {
  constructor(private readonly handler: GapFinderCreateInvestmentIdeasHandler) {}

  @Mutation('gapFinderCreateInvestmentIdeas')
  async main(
    @Args('payload') payload: GapFinderCreateInvestmentIdeaInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
