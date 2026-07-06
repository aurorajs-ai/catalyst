/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderCreateFxRateInput, GapFinderFxRate } from '@api/graphql';
import {
  GapFinderCreateFxRateService,
  GapFinderFindFxRateByIdService,
} from '@app/gap-finder/fx-rate';
import { GapFinderFxRateFieldSchema } from '@app/gap-finder/fx-rate/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateFxRateHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateFxRateService,
    private readonly findByIdService: GapFinderFindFxRateByIdService,
  ) {}

  @EmitEvent('gapFinder.fxRate.created')
  @ApplySchema(GapFinderFxRateFieldSchema)
  async main(
    payload: GapFinderCreateFxRateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderFxRate> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
