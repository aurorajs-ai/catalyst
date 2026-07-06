/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig, GapFinderUpdateAiTaskConfigsInput } from '@api/graphql';
import {
  GapFinderGetAiTaskConfigsService,
  GapFinderUpdateAiTaskConfigsService,
} from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAiTaskConfigsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateAiTaskConfigsService,
    private readonly getService: GapFinderGetAiTaskConfigsService,
  ) {}

  @EmitEvent('gapFinder.aiTaskConfig.updated')
  @ApplySchema(GapFinderAiTaskConfigFieldSchema)
  async main(
    payload: GapFinderUpdateAiTaskConfigsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
