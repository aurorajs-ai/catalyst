/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderFindPositionEventByIdService } from '@app/gap-finder/position-event';
import { GapFinderPositionEventFieldSchema } from '@app/gap-finder/position-event/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindPositionEventByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindPositionEventByIdService) {}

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

    return positionEvent;
  }
}
