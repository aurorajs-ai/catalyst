/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderFindInvestmentIdeaByIdHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.get')
export class GapFinderFindInvestmentIdeaByIdResolver {
  constructor(private readonly handler: GapFinderFindInvestmentIdeaByIdHandler) {}

  @Query('gapFinderFindInvestmentIdeaById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderInvestmentIdea> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
