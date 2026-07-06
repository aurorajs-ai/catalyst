/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import { GapFinderFindStudyRunByIdHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.get')
export class GapFinderFindStudyRunByIdResolver {
  constructor(private readonly handler: GapFinderFindStudyRunByIdHandler) {}

  @Query('gapFinderFindStudyRunById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderStudyRun> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
