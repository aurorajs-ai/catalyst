/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/paginate/tools-paginate-assistant-usage-policies.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAssistantUsagePoliciesHandler {
  constructor(private readonly paginateService: ToolsPaginateAssistantUsagePoliciesService) {}

  @Format(ToolsAssistantUsagePolicyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
