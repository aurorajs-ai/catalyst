/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsDrizzleAssistantUsageRepository } from '@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAssistantUsagesService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsageRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ToolsAssistantUsage>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
