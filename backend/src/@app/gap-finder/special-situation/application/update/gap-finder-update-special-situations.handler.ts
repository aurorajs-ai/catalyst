/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituation, GapFinderUpdateSpecialSituationsInput } from '@api/graphql';
import {
  GapFinderGetSpecialSituationsService,
  GapFinderUpdateSpecialSituationsService,
} from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateSpecialSituationsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateSpecialSituationsService,
    private readonly getService: GapFinderGetSpecialSituationsService,
  ) {}

  @EmitEvent('gapFinder.specialSituation.updated')
  @ApplySchema(GapFinderSpecialSituationFieldSchema)
  async main(
    payload: GapFinderUpdateSpecialSituationsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
