/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistory } from '@api/graphql.js';
import { ToolsFindStateMachineHistoryService } from '@app/tools/state-machine-history/application/find/tools-find-state-machine-history.service.js';
import { ToolsStateMachineHistoryFieldSchema } from '@app/tools/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineHistoryHandler {
  constructor(private readonly findService: ToolsFindStateMachineHistoryService) {}

  @Format(ToolsStateMachineHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineHistory> {
    const stateMachineHistory = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineHistory) {
      throw new NotFoundException(`ToolsStateMachineHistory not found`);
    }

    return stateMachineHistory;
  }
}
