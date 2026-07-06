/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderDrizzleAiTaskConfigRepository } from '@app/gap-finder/ai-task-config';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAiTaskConfigByIdService {
  constructor(private readonly repository: GapFinderDrizzleAiTaskConfigRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const aiTaskConfig = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(aiTaskConfig.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
