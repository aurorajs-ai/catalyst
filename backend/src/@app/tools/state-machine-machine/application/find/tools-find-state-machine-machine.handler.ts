/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsFindStateMachineMachineService } from '@app/tools/state-machine-machine/application/find/tools-find-state-machine-machine.service.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineMachineHandler {
  constructor(private readonly findService: ToolsFindStateMachineMachineService) {}

  @Format(ToolsStateMachineMachineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine> {
    const stateMachineMachine = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineMachine) {
      throw new NotFoundException(`ToolsStateMachineMachine not found`);
    }

    return stateMachineMachine;
  }
}
