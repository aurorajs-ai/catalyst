/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationStateMachineTransition,
  AutomationUpdateStateMachineTransitionByIdInput,
} from '@api/graphql.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/index.js';
import { AutomationFindStateMachineTransitionByIdService } from '@app/automation/state-machine-transition/application/find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationUpdateStateMachineTransitionByIdService } from '@app/automation/state-machine-transition/application/update/automation-update-state-machine-transition-by-id.service.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateStateMachineTransitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateStateMachineTransitionByIdService,
    private readonly findByIdService: AutomationFindStateMachineTransitionByIdService,
    // #region customizations
    private readonly stateFindByIdService: AutomationFindStateMachineStateByIdService,
    // #endregion
  ) {}

  @EmitEvent('automation.stateMachineTransition.updated')
  @ApplySchema({ schema: AutomationStateMachineTransitionFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateStateMachineTransitionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransition> {
    const stateMachineTransition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransition) {
      throw new NotFoundException(
        `AutomationStateMachineTransition with id: ${payload.id}, not found`,
      );
    }

    // #region customizations
    // A new end of the edge must belong to the transition's machine (`machineId` is createOnly, so
    // the persisted one is authoritative). Ends the payload leaves unchanged were validated when
    // the row was written.
    for (const stateId of [payload.fromStateId, payload.toStateId]) {
      if (
        stateId === undefined ||
        stateId === stateMachineTransition.fromStateId ||
        stateId === stateMachineTransition.toStateId
      ) {
        continue;
      }

      const state = await this.stateFindByIdService.main(stateId, {}, handlerMeta);

      if (state?.machineId !== stateMachineTransition.machineId) {
        throw automationStateMachineBadRequest(
          'stateMachineTransitionStateForeign',
          `State ${stateId} does not belong to machine ${stateMachineTransition.machineId}`,
          { stateId, machineId: stateMachineTransition.machineId },
        );
      }
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, stateMachineTransition);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
