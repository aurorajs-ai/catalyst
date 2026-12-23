/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsGetAgentCasesService } from '@app/tools/agent-case/application/get/tools-get-agent-cases.service.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentCasesHandler {
  constructor(private readonly getService: ToolsGetAgentCasesService) {}

  @Format(ToolsAgentCaseFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCase[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
