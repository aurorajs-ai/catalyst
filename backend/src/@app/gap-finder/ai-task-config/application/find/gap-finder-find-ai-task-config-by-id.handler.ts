/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderFindAiTaskConfigByIdService } from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiTaskConfigByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindAiTaskConfigByIdService) {}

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

    return aiTaskConfig;
  }
}
