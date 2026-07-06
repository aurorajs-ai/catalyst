/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderCreateSpecialSituationInput } from '@api/graphql';
import { GapFinderCreateSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.specialSituation.create')
export class GapFinderCreateSpecialSituationsResolver {
  constructor(private readonly handler: GapFinderCreateSpecialSituationsHandler) {}

  @Mutation('gapFinderCreateSpecialSituations')
  async main(
    @Args('payload') payload: GapFinderCreateSpecialSituationInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
