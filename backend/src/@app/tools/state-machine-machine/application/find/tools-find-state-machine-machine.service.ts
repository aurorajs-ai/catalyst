/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsDrizzleStateMachineMachineRepository } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineMachineService {
  constructor(private readonly repository: ToolsDrizzleStateMachineMachineRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine> {
    const stateMachineMachine = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineMachine;
  }
}
