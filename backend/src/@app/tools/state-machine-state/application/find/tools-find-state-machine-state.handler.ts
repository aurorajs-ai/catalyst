/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { ToolsFindStateMachineStateService } from '@app/tools/state-machine-state/application/find/tools-find-state-machine-state.service.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineStateHandler {
  constructor(private readonly findService: ToolsFindStateMachineStateService) {}

  @Format(ToolsStateMachineStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineState> {
    const stateMachineState = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`ToolsStateMachineState not found`);
    }

    return stateMachineState;
  }
}
