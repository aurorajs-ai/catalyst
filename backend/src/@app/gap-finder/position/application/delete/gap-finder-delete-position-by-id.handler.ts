/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition } from '@api/graphql';
import {
  GapFinderDeletePositionByIdService,
  GapFinderFindPositionByIdService,
} from '@app/gap-finder/position';
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeletePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeletePositionByIdService,
    private readonly findByIdService: GapFinderFindPositionByIdService,
  ) {}

  @EmitEvent('gapFinder.position.deleted')
  @Format(GapFinderPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition> {
    const position = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`GapFinderPosition with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return position;
  }
}
