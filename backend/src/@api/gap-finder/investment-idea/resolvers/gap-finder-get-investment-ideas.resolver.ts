/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderGetInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.get')
export class GapFinderGetInvestmentIdeasResolver {
  constructor(private readonly handler: GapFinderGetInvestmentIdeasHandler) {}

  @Query('gapFinderGetInvestmentIdeas')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderInvestmentIdea[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
