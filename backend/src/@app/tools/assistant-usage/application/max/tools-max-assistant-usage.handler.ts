/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsMaxAssistantUsageService } from '@app/tools/assistant-usage/application/max/tools-max-assistant-usage.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsMaxAssistantUsageHandler {
  constructor(private readonly maxService: ToolsMaxAssistantUsageService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.maxService.main(column, queryStatement, constraint, handlerMeta);
  }
}
