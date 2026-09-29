/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionInput,
  ToolsStateMachineTransition,
} from '@api/graphql.js';
import { toolsStateMachineBadRequest } from '@app/tools/shared/index.js';
import { ToolsFindStateMachineStateByIdService } from '@app/tools/state-machine-state/index.js';
import { ToolsCreateStateMachineTransitionService } from '@app/tools/state-machine-transition/application/create/tools-create-state-machine-transition.service.js';
import { ToolsFindStateMachineTransitionByIdService } from '@app/tools/state-machine-transition/application/find/tools-find-state-machine-transition-by-id.service.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineTransitionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineTransitionService,
    private readonly findByIdService: ToolsFindStateMachineTransitionByIdService,
    // #region customizations
    private readonly stateFindByIdService: ToolsFindStateMachineStateByIdService,
    // #endregion
  ) {}

  @EmitEvent('tools.stateMachineTransition.created')
  @ApplySchema({ schema: ToolsStateMachineTransitionFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineTransitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition> {
    // #region customizations
    // Both ends of the edge must belong to the transition's own machine. A missing state is
    // treated the same way: the foreign key would reject it later, but without a translated message.
    for (const stateId of [payload.fromStateId, payload.toStateId]) {
      const state = await this.stateFindByIdService.main(stateId, {}, handlerMeta);

      if (state?.machineId !== payload.machineId) {
        throw toolsStateMachineBadRequest(
          'stateMachineTransitionStateForeign',
          `State ${stateId} does not belong to machine ${payload.machineId}`,
          { stateId, machineId: payload.machineId },
        );
      }
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
