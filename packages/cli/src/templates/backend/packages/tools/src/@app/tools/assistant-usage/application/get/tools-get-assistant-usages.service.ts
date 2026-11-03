/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsDrizzleAssistantUsageRepository } from '@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAssistantUsagesService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsageRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsage[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
