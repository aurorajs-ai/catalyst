/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsFindAssistantUsageService } from '@app/tools/assistant-usage/application/find/tools-find-assistant-usage.service.js';
import { ToolsAssistantUsageFieldSchema } from '@app/tools/assistant-usage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantUsageHandler {
  constructor(private readonly findService: ToolsFindAssistantUsageService) {}

  @Format(ToolsAssistantUsageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsage> {
    const assistantUsage = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!assistantUsage) {
      throw new NotFoundException(`ToolsAssistantUsage not found`);
    }

    return assistantUsage;
  }
}
