/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import { GapFinderGetAiPricesHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.get')
export class GapFinderGetAiPricesResolver {
  constructor(private readonly handler: GapFinderGetAiPricesHandler) {}

  @Query('gapFinderGetAiPrices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAiPrice[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
