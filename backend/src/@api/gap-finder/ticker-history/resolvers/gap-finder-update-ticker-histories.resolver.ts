/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory, GapFinderUpdateTickerHistoriesInput } from '@api/graphql';
import { GapFinderUpdateTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.update')
export class GapFinderUpdateTickerHistoriesResolver {
  constructor(private readonly handler: GapFinderUpdateTickerHistoriesHandler) {}

  @Mutation('gapFinderUpdateTickerHistories')
  async main(
    @Args('payload') payload: GapFinderUpdateTickerHistoriesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderTickerHistory[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
