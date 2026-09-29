/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { toolsStateMachineBadRequest } from '@app/tools/shared/index.js';
import { ToolsDeleteStateMachineStateByIdService } from '@app/tools/state-machine-state/application/delete/tools-delete-state-machine-state-by-id.service.js';
import { ToolsFindStateMachineStateByIdService } from '@app/tools/state-machine-state/application/find/tools-find-state-machine-state-by-id.service.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteStateMachineStateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteStateMachineStateByIdService,
    private readonly findByIdService: ToolsFindStateMachineStateByIdService,
  ) {}

  @EmitEvent('tools.stateMachineState.deleted')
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

    // #region customizations
    // The consumer's code depends on minimum states, and a machine cannot be left without its
    // initial state (new items would have nowhere to enter). Deletes are physical, so both
    // checks run before any write.
    if (stateMachineState.isMinimum) {
      throw toolsStateMachineBadRequest(
        'stateMachineMinimumNotDeletable',
        `The minimum state "${stateMachineState.code}" cannot be deleted`,
        { code: stateMachineState.code },
      );
    }

    if (stateMachineState.isInitial) {
      throw toolsStateMachineBadRequest(
        'stateMachineInitialNotDeletable',
        `The initial state "${stateMachineState.code}" cannot be deleted`,
        { code: stateMachineState.code },
      );
    }
    // #endregion

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return stateMachineState;
  }
}
