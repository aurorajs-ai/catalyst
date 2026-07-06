/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import {
  GapFinderDeleteAiTaskConfigByIdService,
  GapFinderFindAiTaskConfigByIdService,
} from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteAiTaskConfigByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteAiTaskConfigByIdService,
    private readonly findByIdService: GapFinderFindAiTaskConfigByIdService,
  ) {}

  @EmitEvent('gapFinder.aiTaskConfig.deleted')
  @Format(GapFinderAiTaskConfigFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig> {
    const aiTaskConfig = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!aiTaskConfig) {
      throw new NotFoundException(`GapFinderAiTaskConfig with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return aiTaskConfig;
  }
}
