/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy } from '@api/graphql';
import { GapFinderFindStudyByIdHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.get')
export class GapFinderFindStudyByIdResolver {
  constructor(private readonly handler: GapFinderFindStudyByIdHandler) {}

  @Query('gapFinderFindStudyById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderStudy> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
