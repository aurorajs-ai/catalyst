import { GapFinderValidateTickerResult } from '@api/graphql';
import { LaunchStudyHandler } from '@app/gap-finder/pipeline';
import { Auth } from '@aurora/decorators';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.pipeline.access')
export class GapFinderValidateTickerResolver {
  constructor(private readonly handler: LaunchStudyHandler) {}

  @Query('gapFinderValidateTicker')
  async main(@Args('ticker') ticker: string): Promise<GapFinderValidateTickerResult> {
    return await this.handler.validateTicker(ticker);
  }
}
