/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsFindStateMachineMachineByIdService } from '@app/tools/state-machine-machine/application/find/tools-find-state-machine-machine-by-id.service.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineMachineByIdHandler {
  constructor(private readonly findByIdService: ToolsFindStateMachineMachineByIdService) {}

  @Format(ToolsStateMachineMachineFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine> {
    const stateMachineMachine = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineMachine) {
      throw new NotFoundException(`ToolsStateMachineMachine with id: ${id}, not found`);
    }

    return stateMachineMachine;
  }
}
