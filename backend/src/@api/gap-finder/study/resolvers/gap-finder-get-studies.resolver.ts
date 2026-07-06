/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy } from '@api/graphql';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.get')
export class GapFinderGetStudiesResolver {
  constructor(private readonly handler: GapFinderGetStudiesHandler) {}

  @Query('gapFinderGetStudies')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderStudy[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
