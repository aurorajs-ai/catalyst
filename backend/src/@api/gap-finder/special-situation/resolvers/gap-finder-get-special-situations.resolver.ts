/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderGetSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.specialSituation.get')
export class GapFinderGetSpecialSituationsResolver {
  constructor(private readonly handler: GapFinderGetSpecialSituationsHandler) {}

  @Query('gapFinderGetSpecialSituations')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderSpecialSituation[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
