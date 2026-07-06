/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import { GapFinderFindMarketShareByIdHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.marketShare.get')
export class GapFinderFindMarketShareByIdResolver {
  constructor(private readonly handler: GapFinderFindMarketShareByIdHandler) {}

  @Query('gapFinderFindMarketShareById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderMarketShare> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
