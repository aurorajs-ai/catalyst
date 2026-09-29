/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistory } from '@api/graphql.js';
import { ToolsDrizzleStateMachineHistoryRepository } from '@app/tools/state-machine-history/infrastructure/drizzle/tools-drizzle-state-machine-history.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineHistoryByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineHistoryRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineHistory> {
    const stateMachineHistory = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return stateMachineHistory;
  }
}
