/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import {
  GapFinderDeletePositionEventsService,
  GapFinderGetPositionEventsService,
} from '@app/gap-finder/position-event';
import { GapFinderPositionEventFieldSchema } from '@app/gap-finder/position-event/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeletePositionEventsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeletePositionEventsService,
    private readonly getService: GapFinderGetPositionEventsService,
  ) {}

  @EmitEvent('gapFinder.positionEvent.deleted')
  @Format(GapFinderPositionEventFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPositionEvent[]> {
    const positionEvents = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return positionEvents;
  }
}
