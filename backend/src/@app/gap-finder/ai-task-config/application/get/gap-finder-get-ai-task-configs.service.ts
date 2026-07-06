/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderDrizzleAiTaskConfigRepository } from '@app/gap-finder/ai-task-config';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetAiTaskConfigsService {
  constructor(private readonly repository: GapFinderDrizzleAiTaskConfigRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
