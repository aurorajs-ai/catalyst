/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderGetPositionEventsHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.get')
export class GapFinderGetPositionEventsResolver {
  constructor(private readonly handler: GapFinderGetPositionEventsHandler) {}

  @Query('gapFinderGetPositionEvents')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPositionEvent[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
