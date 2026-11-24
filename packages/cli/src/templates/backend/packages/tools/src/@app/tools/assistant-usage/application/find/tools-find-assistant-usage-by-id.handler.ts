/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsFindAssistantUsageByIdService } from '@app/tools/assistant-usage/application/find/tools-find-assistant-usage-by-id.service.js';
import { ToolsAssistantUsageFieldSchema } from '@app/tools/assistant-usage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantUsageByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAssistantUsageByIdService) {}

  @Format(ToolsAssistantUsageFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsage> {
    const assistantUsage = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!assistantUsage) {
      throw new NotFoundException(`ToolsAssistantUsage with id: ${id}, not found`);
    }

    return assistantUsage;
  }
}
