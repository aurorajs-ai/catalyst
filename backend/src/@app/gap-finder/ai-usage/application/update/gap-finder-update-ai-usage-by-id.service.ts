/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderUpdateAiUsageByIdInput } from '@api/graphql';
import { GapFinderDrizzleAiUsageRepository } from '@app/gap-finder/ai-usage';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateAiUsageByIdService {
  constructor(private readonly repository: GapFinderDrizzleAiUsageRepository) {}

  async main(
    payload: GapFinderUpdateAiUsageByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
