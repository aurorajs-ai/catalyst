/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentBatteryResultsService } from '@app/tools/agent-battery-result/application/paginate/tools-paginate-agent-battery-results.service.js';
import { ToolsAgentBatteryResultFieldSchema } from '@app/tools/agent-battery-result/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentBatteryResultsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentBatteryResultsService) {}

  @Format(ToolsAgentBatteryResultFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
