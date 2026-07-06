/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import {
  GapFinderDeletePositionEventByIdService,
  GapFinderFindPositionEventByIdService,
} from '@app/gap-finder/position-event';
import { GapFinderPositionEventFieldSchema } from '@app/gap-finder/position-event/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeletePositionEventByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeletePositionEventByIdService,
    private readonly findByIdService: GapFinderFindPositionEventByIdService,
  ) {}

  @EmitEvent('gapFinder.positionEvent.deleted')
  @Format(GapFinderPositionEventFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPositionEvent> {
    const positionEvent = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!positionEvent) {
      throw new NotFoundException(`GapFinderPositionEvent with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return positionEvent;
  }
}
