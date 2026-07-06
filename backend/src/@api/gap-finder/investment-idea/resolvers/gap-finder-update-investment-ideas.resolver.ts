/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea, GapFinderUpdateInvestmentIdeasInput } from '@api/graphql';
import { GapFinderUpdateInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.update')
export class GapFinderUpdateInvestmentIdeasResolver {
  constructor(private readonly handler: GapFinderUpdateInvestmentIdeasHandler) {}

  @Mutation('gapFinderUpdateInvestmentIdeas')
  async main(
    @Args('payload') payload: GapFinderUpdateInvestmentIdeasInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderInvestmentIdea[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
