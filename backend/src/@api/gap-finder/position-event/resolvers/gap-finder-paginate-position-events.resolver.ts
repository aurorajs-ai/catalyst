/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginatePositionEventsHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.get')
export class GapFinderPaginatePositionEventsResolver {
  constructor(private readonly handler: GapFinderPaginatePositionEventsHandler) {}

  @Query('gapFinderPaginatePositionEvents')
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
