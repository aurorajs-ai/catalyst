/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderCreateAiTaskConfigInput } from '@api/graphql';
import { GapFinderCreateAiTaskConfigsService } from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAiTaskConfigsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAiTaskConfigsService,
  ) {}

  @EmitEvent('gapFinder.aiTaskConfig.created', { returnInputPayload: true })
  @ApplySchema(GapFinderAiTaskConfigFieldSchema)
  async main(
    payload: GapFinderCreateAiTaskConfigInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
