/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderCreateAiTaskConfigInput } from '@api/graphql';
import { GapFinderDrizzleAiTaskConfigRepository } from '@app/gap-finder/ai-task-config';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateAiTaskConfigsService {
  constructor(private readonly repository: GapFinderDrizzleAiTaskConfigRepository) {}

  async main(
    payload: GapFinderCreateAiTaskConfigInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
