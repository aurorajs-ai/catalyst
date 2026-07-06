/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderUpdateWatchlistItemByIdInput, GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderUpdateWatchlistItemByIdHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.watchlistItem.update')
export class GapFinderUpdateWatchlistItemByIdResolver {
  constructor(private readonly handler: GapFinderUpdateWatchlistItemByIdHandler) {}

  @Mutation('gapFinderUpdateWatchlistItemById')
  async main(
    @Args('payload') payload: GapFinderUpdateWatchlistItemByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderWatchlistItem> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
