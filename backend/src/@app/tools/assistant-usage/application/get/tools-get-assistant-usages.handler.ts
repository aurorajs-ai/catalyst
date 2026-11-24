/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsGetAssistantUsagesService } from '@app/tools/assistant-usage/application/get/tools-get-assistant-usages.service.js';
import { ToolsAssistantUsageFieldSchema } from '@app/tools/assistant-usage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAssistantUsagesHandler {
  constructor(private readonly getService: ToolsGetAssistantUsagesService) {}

  @Format(ToolsAssistantUsageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsage[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
