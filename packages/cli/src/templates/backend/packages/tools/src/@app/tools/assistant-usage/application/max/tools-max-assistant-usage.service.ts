/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsDrizzleAssistantUsageRepository } from '@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsMaxAssistantUsageService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsageRepository) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.repository.max(column, {
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
