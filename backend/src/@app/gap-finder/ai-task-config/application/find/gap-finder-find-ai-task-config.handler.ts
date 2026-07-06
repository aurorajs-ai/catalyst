/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderFindAiTaskConfigService } from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiTaskConfigHandler {
  constructor(private readonly findService: GapFinderFindAiTaskConfigService) {}

  @Format(GapFinderAiTaskConfigFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig> {
    const aiTaskConfig = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!aiTaskConfig) {
      throw new NotFoundException(`GapFinderAiTaskConfig not found`);
    }

    return aiTaskConfig;
  }
}
