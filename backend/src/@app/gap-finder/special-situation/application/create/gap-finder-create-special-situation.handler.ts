/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderCreateSpecialSituationInput, GapFinderSpecialSituation } from '@api/graphql';
import {
  GapFinderCreateSpecialSituationService,
  GapFinderFindSpecialSituationByIdService,
} from '@app/gap-finder/special-situation';
import { GapFinderSpecialSituationFieldSchema } from '@app/gap-finder/special-situation/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateSpecialSituationHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateSpecialSituationService,
    private readonly findByIdService: GapFinderFindSpecialSituationByIdService,
  ) {}

  @EmitEvent('gapFinder.specialSituation.created')
  @ApplySchema(GapFinderSpecialSituationFieldSchema)
  async main(
    payload: GapFinderCreateSpecialSituationInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSpecialSituation> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
