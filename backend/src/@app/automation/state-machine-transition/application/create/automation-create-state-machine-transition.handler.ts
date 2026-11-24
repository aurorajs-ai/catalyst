/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionInput,
  AutomationStateMachineTransition,
} from '@api/graphql.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/index.js';
import { AutomationCreateStateMachineTransitionService } from '@app/automation/state-machine-transition/application/create/automation-create-state-machine-transition.service.js';
import { AutomationFindStateMachineTransitionByIdService } from '@app/automation/state-machine-transition/application/find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineTransitionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineTransitionService,
    private readonly findByIdService: AutomationFindStateMachineTransitionByIdService,
    // #region customizations
    private readonly stateFindByIdService: AutomationFindStateMachineStateByIdService,
    // #endregion
  ) {}

  @EmitEvent('automation.stateMachineTransition.created')
  @ApplySchema({ schema: AutomationStateMachineTransitionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineTransitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransition> {
    // #region customizations
    // Both ends of the edge must belong to the transition's own machine. A missing state is
    // treated the same way: the foreign key would reject it later, but without a translated message.
    for (const stateId of [payload.fromStateId, payload.toStateId]) {
      const state = await this.stateFindByIdService.main(stateId, {}, handlerMeta);

      if (state?.machineId !== payload.machineId) {
        throw automationStateMachineBadRequest(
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
