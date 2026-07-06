/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCreateWatchlistItemInput } from '@api/graphql';
import { GapFinderCreateWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.watchlistItem.create')
export class GapFinderCreateWatchlistItemsResolver {
  constructor(private readonly handler: GapFinderCreateWatchlistItemsHandler) {}

  @Mutation('gapFinderCreateWatchlistItems')
  async main(
    @Args('payload') payload: GapFinderCreateWatchlistItemInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
