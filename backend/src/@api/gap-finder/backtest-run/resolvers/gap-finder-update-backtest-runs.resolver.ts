/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun, GapFinderUpdateBacktestRunsInput } from '@api/graphql';
import { GapFinderUpdateBacktestRunsHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestRun.update')
export class GapFinderUpdateBacktestRunsResolver {
  constructor(private readonly handler: GapFinderUpdateBacktestRunsHandler) {}

  @Mutation('gapFinderUpdateBacktestRuns')
  async main(
    @Args('payload') payload: GapFinderUpdateBacktestRunsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderBacktestRun[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
