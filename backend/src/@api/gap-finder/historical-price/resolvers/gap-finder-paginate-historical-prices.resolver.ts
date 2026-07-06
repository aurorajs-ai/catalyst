/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.get')
export class GapFinderPaginateHistoricalPricesResolver {
  constructor(private readonly handler: GapFinderPaginateHistoricalPricesHandler) {}

  @Query('gapFinderPaginateHistoricalPrices')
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
