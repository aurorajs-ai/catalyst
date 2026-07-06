/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation, GapFinderUpdateSpecialSituationsInput } from '@api/graphql';
import { GapFinderUpdateSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.specialSituation.update')
export class GapFinderUpdateSpecialSituationsResolver {
  constructor(private readonly handler: GapFinderUpdateSpecialSituationsHandler) {}

  @Mutation('gapFinderUpdateSpecialSituations')
  async main(
    @Args('payload') payload: GapFinderUpdateSpecialSituationsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSpecialSituation[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
