/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCreateHistoricalPriceInput, GapFinderHistoricalPrice } from '@api/graphql';
import { GapFinderCreateHistoricalPriceHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.create')
export class GapFinderCreateHistoricalPriceResolver {
  constructor(private readonly handler: GapFinderCreateHistoricalPriceHandler) {}

  @Mutation('gapFinderCreateHistoricalPrice')
  async main(
    @Args('payload') payload: GapFinderCreateHistoricalPriceInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderHistoricalPrice> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
