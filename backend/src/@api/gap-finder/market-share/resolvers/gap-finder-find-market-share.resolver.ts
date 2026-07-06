/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import { GapFinderFindMarketShareHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.marketShare.get')
export class GapFinderFindMarketShareResolver {
  constructor(private readonly handler: GapFinderFindMarketShareHandler) {}

  @Query('gapFinderFindMarketShare')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderMarketShare> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
