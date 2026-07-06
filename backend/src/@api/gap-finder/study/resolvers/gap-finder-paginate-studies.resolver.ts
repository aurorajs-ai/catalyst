/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.get')
export class GapFinderPaginateStudiesResolver {
  constructor(private readonly handler: GapFinderPaginateStudiesHandler) {}

  @Query('gapFinderPaginateStudies')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
