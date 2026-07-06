/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.get')
export class GapFinderPaginateInvestmentIdeasResolver {
  constructor(private readonly handler: GapFinderPaginateInvestmentIdeasHandler) {}

  @Query('gapFinderPaginateInvestmentIdeas')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
