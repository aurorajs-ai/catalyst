/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate, GapFinderUpdateFxRatesInput } from '@api/graphql';
import { GapFinderUpdateFxRatesHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.fxRate.update')
export class GapFinderUpdateFxRatesResolver {
  constructor(private readonly handler: GapFinderUpdateFxRatesHandler) {}

  @Mutation('gapFinderUpdateFxRates')
  async main(
    @Args('payload') payload: GapFinderUpdateFxRatesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderFxRate[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
