/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsDrizzleAssistantUsagePolicyRepository } from '@app/tools/assistant-usage-policy/infrastructure/drizzle/tools-drizzle-assistant-usage-policy.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteAssistantUsagePolicyByIdService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsagePolicyRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const assistantUsagePolicy = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(assistantUsagePolicy.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
