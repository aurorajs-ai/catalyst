/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderFindPositionEventByIdHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.get')
export class GapFinderFindPositionEventByIdResolver {
  constructor(private readonly handler: GapFinderFindPositionEventByIdHandler) {}

  @Query('gapFinderFindPositionEventById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPositionEvent> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
