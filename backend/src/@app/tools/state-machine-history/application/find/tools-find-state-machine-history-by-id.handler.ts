/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistory } from '@api/graphql.js';
import { ToolsFindStateMachineHistoryByIdService } from '@app/tools/state-machine-history/application/find/tools-find-state-machine-history-by-id.service.js';
import { ToolsStateMachineHistoryFieldSchema } from '@app/tools/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineHistoryByIdHandler {
  constructor(private readonly findByIdService: ToolsFindStateMachineHistoryByIdService) {}

  @Format(ToolsStateMachineHistoryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineHistory> {
    const stateMachineHistory = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineHistory) {
      throw new NotFoundException(`ToolsStateMachineHistory with id: ${id}, not found`);
    }

    return stateMachineHistory;
  }
}
