/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderDrizzleAiTaskConfigRepository } from '@app/gap-finder/ai-task-config';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAiTaskConfigsService {
  constructor(private readonly repository: GapFinderDrizzleAiTaskConfigRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const aiTaskConfigs = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (aiTaskConfigs.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
