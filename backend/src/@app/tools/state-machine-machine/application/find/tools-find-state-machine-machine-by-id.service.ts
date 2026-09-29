/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsDrizzleStateMachineMachineRepository } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineMachineByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineMachineRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine> {
    const stateMachineMachine = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return stateMachineMachine;
  }
}
