/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice } from '@api/graphql';
import { GapFinderFindHistoricalPriceByIdHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.get')
export class GapFinderFindHistoricalPriceByIdResolver {
  constructor(private readonly handler: GapFinderFindHistoricalPriceByIdHandler) {}

  @Query('gapFinderFindHistoricalPriceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderHistoricalPrice> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
