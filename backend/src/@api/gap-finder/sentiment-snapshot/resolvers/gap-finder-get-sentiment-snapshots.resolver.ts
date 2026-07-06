/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderGetSentimentSnapshotsHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderGetSentimentSnapshotsResolver {
  constructor(private readonly handler: GapFinderGetSentimentSnapshotsHandler) {}

  @Query('gapFinderGetSentimentSnapshots')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderSentimentSnapshot[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
