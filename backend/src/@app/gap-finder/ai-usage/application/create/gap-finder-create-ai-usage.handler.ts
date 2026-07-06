/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage, GapFinderCreateAiUsageInput } from '@api/graphql';
import {
  GapFinderCreateAiUsageService,
  GapFinderFindAiUsageByIdService,
} from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAiUsageHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAiUsageService,
    private readonly findByIdService: GapFinderFindAiUsageByIdService,
  ) {}

  @EmitEvent('gapFinder.aiUsage.created')
  @ApplySchema(GapFinderAiUsageFieldSchema)
  async main(
    payload: GapFinderCreateAiUsageInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiUsage> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
