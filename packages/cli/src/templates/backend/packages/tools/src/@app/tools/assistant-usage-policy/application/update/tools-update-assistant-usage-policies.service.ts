/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsUpdateAssistantUsagePoliciesInput } from '@api/graphql.js';
import { ToolsDrizzleAssistantUsagePolicyRepository } from '@app/tools/assistant-usage-policy/infrastructure/drizzle/tools-drizzle-assistant-usage-policy.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateAssistantUsagePoliciesService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsagePolicyRepository) {}

  async main(
    payload: ToolsUpdateAssistantUsagePoliciesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
