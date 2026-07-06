/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition, GapFinderUpdatePositionsInput } from '@api/graphql';
import {
  GapFinderGetPositionsService,
  GapFinderUpdatePositionsService,
} from '@app/gap-finder/position';
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdatePositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdatePositionsService,
    private readonly getService: GapFinderGetPositionsService,
  ) {}

  @EmitEvent('gapFinder.position.updated')
  @ApplySchema(GapFinderPositionFieldSchema)
  async main(
    payload: GapFinderUpdatePositionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
