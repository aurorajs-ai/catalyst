/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate, GapFinderUpdateFxRateByIdInput } from '@api/graphql';
import { GapFinderUpdateFxRateByIdHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.fxRate.update')
export class GapFinderUpdateFxRateByIdResolver {
  constructor(private readonly handler: GapFinderUpdateFxRateByIdHandler) {}

  @Mutation('gapFinderUpdateFxRateById')
  async main(
    @Args('payload') payload: GapFinderUpdateFxRateByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderFxRate> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
