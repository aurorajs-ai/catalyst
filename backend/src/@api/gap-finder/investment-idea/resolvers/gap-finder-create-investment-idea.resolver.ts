/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderCreateInvestmentIdeaInput, GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderCreateInvestmentIdeaHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.create')
export class GapFinderCreateInvestmentIdeaResolver {
  constructor(private readonly handler: GapFinderCreateInvestmentIdeaHandler) {}

  @Mutation('gapFinderCreateInvestmentIdea')
  async main(
    @Args('payload') payload: GapFinderCreateInvestmentIdeaInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderInvestmentIdea> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
