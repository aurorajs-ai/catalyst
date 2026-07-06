/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderCreateSpecialSituationInput, GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderCreateSpecialSituationHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.specialSituation.create')
export class GapFinderCreateSpecialSituationResolver {
  constructor(private readonly handler: GapFinderCreateSpecialSituationHandler) {}

  @Mutation('gapFinderCreateSpecialSituation')
  async main(
    @Args('payload') payload: GapFinderCreateSpecialSituationInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSpecialSituation> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
