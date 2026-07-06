/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderCreatePositionEventInput, GapFinderPositionEvent } from '@api/graphql';
import {
  GapFinderCreatePositionEventService,
  GapFinderFindPositionEventByIdService,
} from '@app/gap-finder/position-event';
import { GapFinderPositionEventFieldSchema } from '@app/gap-finder/position-event/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreatePositionEventHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreatePositionEventService,
    private readonly findByIdService: GapFinderFindPositionEventByIdService,
  ) {}

  @EmitEvent('gapFinder.positionEvent.created')
  @ApplySchema(GapFinderPositionEventFieldSchema)
  async main(
    payload: GapFinderCreatePositionEventInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPositionEvent> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
