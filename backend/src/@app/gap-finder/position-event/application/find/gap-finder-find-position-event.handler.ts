/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderFindPositionEventService } from '@app/gap-finder/position-event';
import { GapFinderPositionEventFieldSchema } from '@app/gap-finder/position-event/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindPositionEventHandler {
  constructor(private readonly findService: GapFinderFindPositionEventService) {}

  @Format(GapFinderPositionEventFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPositionEvent> {
    const positionEvent = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!positionEvent) {
      throw new NotFoundException(`GapFinderPositionEvent not found`);
    }

    return positionEvent;
  }
}
