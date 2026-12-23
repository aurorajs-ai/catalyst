/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentMajorsService } from '@app/tools/agent-major/application/paginate/tools-paginate-agent-majors.service.js';
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentMajorsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentMajorsService) {}

  @Format(ToolsAgentMajorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
