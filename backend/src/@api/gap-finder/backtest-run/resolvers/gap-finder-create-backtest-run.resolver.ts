/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun, GapFinderCreateBacktestRunInput } from '@api/graphql';
import { GapFinderCreateBacktestRunHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestRun.create')
export class GapFinderCreateBacktestRunResolver {
  constructor(private readonly handler: GapFinderCreateBacktestRunHandler) {}

  @Mutation('gapFinderCreateBacktestRun')
  async main(
    @Args('payload') payload: GapFinderCreateBacktestRunInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderBacktestRun> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
