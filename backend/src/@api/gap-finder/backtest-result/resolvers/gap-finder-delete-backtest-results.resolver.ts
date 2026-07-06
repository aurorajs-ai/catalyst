/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderDeleteBacktestResultsHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestResult.delete')
export class GapFinderDeleteBacktestResultsResolver {
  constructor(private readonly handler: GapFinderDeleteBacktestResultsHandler) {}

  @Mutation('gapFinderDeleteBacktestResults')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderBacktestResult[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
