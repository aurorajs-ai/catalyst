/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsDrizzleStateMachineMachineRepository } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineMachinesService {
  constructor(private readonly repository: ToolsDrizzleStateMachineMachineRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
