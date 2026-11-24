/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsDrizzleAssistantUsageRepository } from '@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantUsageByIdService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsageRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsage> {
    const assistantUsage = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return assistantUsage;
  }
}
