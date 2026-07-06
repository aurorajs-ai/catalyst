/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateSentimentSnapshotsHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderPaginateSentimentSnapshotsResolver {
  constructor(private readonly handler: GapFinderPaginateSentimentSnapshotsHandler) {}

  @Query('gapFinderPaginateSentimentSnapshots')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
