/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun, GapFinderUpdateBacktestRunByIdInput } from '@api/graphql';
import { GapFinderUpdateBacktestRunByIdHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestRun.update')
export class GapFinderUpdateBacktestRunByIdResolver {
  constructor(private readonly handler: GapFinderUpdateBacktestRunByIdHandler) {}

  @Mutation('gapFinderUpdateBacktestRunById')
  async main(
    @Args('payload') payload: GapFinderUpdateBacktestRunByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderBacktestRun> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
