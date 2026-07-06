/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult, GapFinderUpdateBacktestResultByIdInput } from '@api/graphql';
import { GapFinderUpdateBacktestResultByIdHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestResult.update')
export class GapFinderUpdateBacktestResultByIdResolver {
  constructor(private readonly handler: GapFinderUpdateBacktestResultByIdHandler) {}

  @Mutation('gapFinderUpdateBacktestResultById')
  async main(
    @Args('payload') payload: GapFinderUpdateBacktestResultByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderBacktestResult> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
