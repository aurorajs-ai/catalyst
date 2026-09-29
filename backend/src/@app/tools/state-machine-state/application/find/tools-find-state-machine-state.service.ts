/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { ToolsDrizzleStateMachineStateRepository } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineStateService {
  constructor(private readonly repository: ToolsDrizzleStateMachineStateRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineState> {
    const stateMachineState = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineState;
  }
}
