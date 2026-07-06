/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCreateHistoricalPriceInput } from '@api/graphql';
import { GapFinderCreateHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.create')
export class GapFinderCreateHistoricalPricesResolver {
  constructor(private readonly handler: GapFinderCreateHistoricalPricesHandler) {}

  @Mutation('gapFinderCreateHistoricalPrices')
  async main(
    @Args('payload') payload: GapFinderCreateHistoricalPriceInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
