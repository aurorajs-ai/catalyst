/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderCreateFxRateInput, GapFinderFxRate } from '@api/graphql';
import { GapFinderCreateFxRateHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.fxRate.create')
export class GapFinderCreateFxRateResolver {
  constructor(private readonly handler: GapFinderCreateFxRateHandler) {}

  @Mutation('gapFinderCreateFxRate')
  async main(
    @Args('payload') payload: GapFinderCreateFxRateInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderFxRate> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
