/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderUpdateWatchlistItemsInput, GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderUpdateWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.watchlistItem.update')
export class GapFinderUpdateWatchlistItemsResolver {
  constructor(private readonly handler: GapFinderUpdateWatchlistItemsHandler) {}

  @Mutation('gapFinderUpdateWatchlistItems')
  async main(
    @Args('payload') payload: GapFinderUpdateWatchlistItemsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderWatchlistItem[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
