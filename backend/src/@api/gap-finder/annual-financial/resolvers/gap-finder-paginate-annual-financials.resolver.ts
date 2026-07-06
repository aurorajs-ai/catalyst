/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.get')
export class GapFinderPaginateAnnualFinancialsResolver {
  constructor(private readonly handler: GapFinderPaginateAnnualFinancialsHandler) {}

  @Query('gapFinderPaginateAnnualFinancials')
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
