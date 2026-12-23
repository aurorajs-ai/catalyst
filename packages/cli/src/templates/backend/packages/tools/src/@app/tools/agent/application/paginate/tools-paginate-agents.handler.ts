/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentsService } from '@app/tools/agent/application/paginate/tools-paginate-agents.service.js';
import { ToolsAgentFieldSchema } from '@app/tools/agent/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentsService) {}

  @Format(ToolsAgentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
