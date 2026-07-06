/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderDrizzleAiUsageRepository } from '@app/gap-finder/ai-usage';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAiUsageByIdService {
  constructor(private readonly repository: GapFinderDrizzleAiUsageRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const aiUsage = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(aiUsage.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
