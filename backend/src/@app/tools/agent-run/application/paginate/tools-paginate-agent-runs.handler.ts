/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentRunsService } from '@app/tools/agent-run/application/paginate/tools-paginate-agent-runs.service.js';
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentRunsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentRunsService) {}

  @Format(ToolsAgentRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
