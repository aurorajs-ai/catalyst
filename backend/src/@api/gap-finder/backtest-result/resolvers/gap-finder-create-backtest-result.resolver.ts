/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult, GapFinderCreateBacktestResultInput } from '@api/graphql';
import { GapFinderCreateBacktestResultHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestResult.create')
export class GapFinderCreateBacktestResultResolver {
  constructor(private readonly handler: GapFinderCreateBacktestResultHandler) {}

  @Mutation('gapFinderCreateBacktestResult')
  async main(
    @Args('payload') payload: GapFinderCreateBacktestResultInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderBacktestResult> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
