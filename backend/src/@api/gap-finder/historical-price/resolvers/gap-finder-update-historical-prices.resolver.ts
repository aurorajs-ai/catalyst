/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice, GapFinderUpdateHistoricalPricesInput } from '@api/graphql';
import { GapFinderUpdateHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.update')
export class GapFinderUpdateHistoricalPricesResolver {
  constructor(private readonly handler: GapFinderUpdateHistoricalPricesHandler) {}

  @Mutation('gapFinderUpdateHistoricalPrices')
  async main(
    @Args('payload') payload: GapFinderUpdateHistoricalPricesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderHistoricalPrice[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
