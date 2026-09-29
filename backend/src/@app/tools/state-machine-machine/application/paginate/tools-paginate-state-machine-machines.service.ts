/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsDrizzleStateMachineMachineRepository } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateStateMachineMachinesService {
  constructor(private readonly repository: ToolsDrizzleStateMachineMachineRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ToolsStateMachineMachine>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
