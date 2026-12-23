/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentCasesService } from '@app/tools/agent-case/application/paginate/tools-paginate-agent-cases.service.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentCasesHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentCasesService) {}

  @Format(ToolsAgentCaseFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
