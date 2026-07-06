/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig, GapFinderCreateAiTaskConfigInput } from '@api/graphql';
import {
  GapFinderCreateAiTaskConfigService,
  GapFinderFindAiTaskConfigByIdService,
} from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAiTaskConfigHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAiTaskConfigService,
    private readonly findByIdService: GapFinderFindAiTaskConfigByIdService,
  ) {}

  @EmitEvent('gapFinder.aiTaskConfig.created')
  @ApplySchema(GapFinderAiTaskConfigFieldSchema)
  async main(
    payload: GapFinderCreateAiTaskConfigInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
