/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice } from '@api/graphql';
import { GapFinderGetHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.get')
export class GapFinderGetHistoricalPricesResolver {
  constructor(private readonly handler: GapFinderGetHistoricalPricesHandler) {}

  @Query('gapFinderGetHistoricalPrices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderHistoricalPrice[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
