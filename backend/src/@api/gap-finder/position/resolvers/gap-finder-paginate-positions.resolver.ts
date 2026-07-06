/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginatePositionsHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.get')
export class GapFinderPaginatePositionsResolver {
  constructor(private readonly handler: GapFinderPaginatePositionsHandler) {}

  @Query('gapFinderPaginatePositions')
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
