/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCreateWatchlistItemInput, GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderCreateWatchlistItemHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.watchlistItem.create')
export class GapFinderCreateWatchlistItemResolver {
  constructor(private readonly handler: GapFinderCreateWatchlistItemHandler) {}

  @Mutation('gapFinderCreateWatchlistItem')
  async main(
    @Args('payload') payload: GapFinderCreateWatchlistItemInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderWatchlistItem> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
