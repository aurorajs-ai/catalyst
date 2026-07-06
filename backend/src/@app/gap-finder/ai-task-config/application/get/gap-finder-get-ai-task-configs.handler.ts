/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderGetAiTaskConfigsService } from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetAiTaskConfigsHandler {
  constructor(private readonly getService: GapFinderGetAiTaskConfigsService) {}

  @Format(GapFinderAiTaskConfigFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
