import { GapFinderPeersPreviewResult } from '@api/graphql';
import { LaunchStudyHandler } from '@app/gap-finder/pipeline';
import { Auth } from '@aurora/decorators';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.pipeline.access')
export class GapFinderPeersPreviewResolver {
  constructor(private readonly handler: LaunchStudyHandler) {}

  @Query('gapFinderPeersPreview')
  async main(@Args('ticker') ticker: string): Promise<GapFinderPeersPreviewResult> {
    return await this.handler.peersPreview(ticker);
  }
}
