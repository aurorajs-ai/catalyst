/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate, GapFinderCreateAnalystEstimateInput } from '@api/graphql';
import {
  GapFinderCreateAnalystEstimateService,
  GapFinderFindAnalystEstimateByIdService,
} from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAnalystEstimateHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAnalystEstimateService,
    private readonly findByIdService: GapFinderFindAnalystEstimateByIdService,
  ) {}

  @EmitEvent('gapFinder.analystEstimate.created')
  @ApplySchema(GapFinderAnalystEstimateFieldSchema)
  async main(
    payload: GapFinderCreateAnalystEstimateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
