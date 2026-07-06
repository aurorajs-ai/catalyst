/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice, GapFinderUpdateHistoricalPriceByIdInput } from '@api/graphql';
import { GapFinderUpdateHistoricalPriceByIdHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.historicalPrice.update')
export class GapFinderUpdateHistoricalPriceByIdResolver {
  constructor(private readonly handler: GapFinderUpdateHistoricalPriceByIdHandler) {}

  @Mutation('gapFinderUpdateHistoricalPriceById')
  async main(
    @Args('payload') payload: GapFinderUpdateHistoricalPriceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderHistoricalPrice> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
