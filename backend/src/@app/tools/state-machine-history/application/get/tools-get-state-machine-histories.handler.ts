/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistory } from '@api/graphql.js';
import { ToolsGetStateMachineHistoriesService } from '@app/tools/state-machine-history/application/get/tools-get-state-machine-histories.service.js';
import { ToolsStateMachineHistoryFieldSchema } from '@app/tools/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineHistoriesHandler {
  constructor(private readonly getService: ToolsGetStateMachineHistoriesService) {}

  @Format(ToolsStateMachineHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineHistory[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
