/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentVersionsService } from '@app/tools/agent-version/application/paginate/tools-paginate-agent-versions.service.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentVersionsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentVersionsService) {}

  @Format(ToolsAgentVersionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
