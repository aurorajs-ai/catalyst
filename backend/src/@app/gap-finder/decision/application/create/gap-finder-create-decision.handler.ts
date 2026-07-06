/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCreateDecisionInput, GapFinderDecision } from '@api/graphql';
import {
  GapFinderCreateDecisionService,
  GapFinderFindDecisionByIdService,
} from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateDecisionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateDecisionService,
    private readonly findByIdService: GapFinderFindDecisionByIdService,
  ) {}

  @EmitEvent('gapFinder.decision.created')
  @ApplySchema(GapFinderDecisionFieldSchema)
  async main(
    payload: GapFinderCreateDecisionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecision> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
