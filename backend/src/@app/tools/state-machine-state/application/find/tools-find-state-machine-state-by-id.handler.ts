/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { ToolsFindStateMachineStateByIdService } from '@app/tools/state-machine-state/application/find/tools-find-state-machine-state-by-id.service.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineStateByIdHandler {
  constructor(private readonly findByIdService: ToolsFindStateMachineStateByIdService) {}

  @Format(ToolsStateMachineStateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineState> {
    const stateMachineState = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`ToolsStateMachineState with id: ${id}, not found`);
    }

    return stateMachineState;
  }
}
