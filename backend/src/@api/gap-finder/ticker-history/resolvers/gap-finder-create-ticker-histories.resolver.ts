/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderCreateTickerHistoryInput } from '@api/graphql';
import { GapFinderCreateTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.create')
export class GapFinderCreateTickerHistoriesResolver {
  constructor(private readonly handler: GapFinderCreateTickerHistoriesHandler) {}

  @Mutation('gapFinderCreateTickerHistories')
  async main(
    @Args('payload') payload: GapFinderCreateTickerHistoryInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
