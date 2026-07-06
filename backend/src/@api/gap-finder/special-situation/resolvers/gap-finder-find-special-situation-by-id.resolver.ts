/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation } from '@api/graphql';
import { GapFinderFindSpecialSituationByIdHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.specialSituation.get')
export class GapFinderFindSpecialSituationByIdResolver {
  constructor(private readonly handler: GapFinderFindSpecialSituationByIdHandler) {}

  @Query('gapFinderFindSpecialSituationById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderSpecialSituation> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
