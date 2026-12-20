/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsDrizzleAssistantUsagePolicyRepository } from '@app/tools/assistant-usage-policy/infrastructure/drizzle/tools-drizzle-assistant-usage-policy.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsDeleteAssistantUsagePolicyByIdService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsagePolicyRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const assistantUsagePolicy = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!assistantUsagePolicy) throw new NotFoundException('ToolsAssistantUsagePolicy not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
