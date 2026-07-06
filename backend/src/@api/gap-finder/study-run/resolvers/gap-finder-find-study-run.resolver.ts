/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import { GapFinderFindStudyRunHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.get')
export class GapFinderFindStudyRunResolver {
  constructor(private readonly handler: GapFinderFindStudyRunHandler) {}

  @Query('gapFinderFindStudyRun')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderStudyRun> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
