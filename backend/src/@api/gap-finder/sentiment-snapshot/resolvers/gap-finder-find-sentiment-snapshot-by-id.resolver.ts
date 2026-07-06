/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderFindSentimentSnapshotByIdHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderFindSentimentSnapshotByIdResolver {
  constructor(private readonly handler: GapFinderFindSentimentSnapshotByIdHandler) {}

  @Query('gapFinderFindSentimentSnapshotById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderSentimentSnapshot> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
