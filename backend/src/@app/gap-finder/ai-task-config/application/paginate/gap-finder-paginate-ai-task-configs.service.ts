/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderDrizzleAiTaskConfigRepository } from '@app/gap-finder/ai-task-config';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateAiTaskConfigsService {
  constructor(private readonly repository: GapFinderDrizzleAiTaskConfigRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<GapFinderAiTaskConfig>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
