/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory, GapFinderUpdateTickerHistoryByIdInput } from '@api/graphql';
import { GapFinderUpdateTickerHistoryByIdHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.update')
export class GapFinderUpdateTickerHistoryByIdResolver {
  constructor(private readonly handler: GapFinderUpdateTickerHistoryByIdHandler) {}

  @Mutation('gapFinderUpdateTickerHistoryById')
  async main(
    @Args('payload') payload: GapFinderUpdateTickerHistoryByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderTickerHistory> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
