/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderFindPositionEventHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.get')
export class GapFinderFindPositionEventResolver {
  constructor(private readonly handler: GapFinderFindPositionEventHandler) {}

  @Query('gapFinderFindPositionEvent')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPositionEvent> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
