/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentBatteryRunsService } from '@app/tools/agent-battery-run/application/paginate/tools-paginate-agent-battery-runs.service.js';
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentBatteryRunsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentBatteryRunsService) {}

  @Format(ToolsAgentBatteryRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
