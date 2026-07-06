/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation, GapFinderUpdateSpecialSituationByIdInput } from '@api/graphql';
import { GapFinderUpdateSpecialSituationByIdHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.specialSituation.update')
export class GapFinderUpdateSpecialSituationByIdResolver {
  constructor(private readonly handler: GapFinderUpdateSpecialSituationByIdHandler) {}

  @Mutation('gapFinderUpdateSpecialSituationById')
  async main(
    @Args('payload') payload: GapFinderUpdateSpecialSituationByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSpecialSituation> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
