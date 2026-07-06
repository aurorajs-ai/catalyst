/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCreatePositionInput, GapFinderPosition } from '@api/graphql';
import {
  GapFinderCreatePositionService,
  GapFinderFindPositionByIdService,
} from '@app/gap-finder/position';
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreatePositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreatePositionService,
    private readonly findByIdService: GapFinderFindPositionByIdService,
  ) {}

  @EmitEvent('gapFinder.position.created')
  @ApplySchema(GapFinderPositionFieldSchema)
  async main(
    payload: GapFinderCreatePositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
