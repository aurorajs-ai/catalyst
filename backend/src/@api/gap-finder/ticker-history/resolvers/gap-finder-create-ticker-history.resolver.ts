/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderCreateTickerHistoryInput, GapFinderTickerHistory } from '@api/graphql';
import { GapFinderCreateTickerHistoryHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.create')
export class GapFinderCreateTickerHistoryResolver {
  constructor(private readonly handler: GapFinderCreateTickerHistoryHandler) {}

  @Mutation('gapFinderCreateTickerHistory')
  async main(
    @Args('payload') payload: GapFinderCreateTickerHistoryInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderTickerHistory> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
