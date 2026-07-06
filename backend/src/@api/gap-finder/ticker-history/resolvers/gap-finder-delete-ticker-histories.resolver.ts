/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import { GapFinderDeleteTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.delete')
export class GapFinderDeleteTickerHistoriesResolver {
  constructor(private readonly handler: GapFinderDeleteTickerHistoriesHandler) {}

  @Mutation('gapFinderDeleteTickerHistories')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderTickerHistory[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
