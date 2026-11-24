/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAssistantUsagesService } from '@app/tools/assistant-usage/application/paginate/tools-paginate-assistant-usages.service.js';
import { ToolsAssistantUsageFieldSchema } from '@app/tools/assistant-usage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAssistantUsagesHandler {
  constructor(private readonly paginateService: ToolsPaginateAssistantUsagesService) {}

  @Format(ToolsAssistantUsageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
