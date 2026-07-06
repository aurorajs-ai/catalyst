/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderCreateBacktestRunInput } from '@api/graphql';
import { GapFinderCreateBacktestRunsHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestRun.create')
export class GapFinderCreateBacktestRunsResolver {
  constructor(private readonly handler: GapFinderCreateBacktestRunsHandler) {}

  @Mutation('gapFinderCreateBacktestRuns')
  async main(
    @Args('payload') payload: GapFinderCreateBacktestRunInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
