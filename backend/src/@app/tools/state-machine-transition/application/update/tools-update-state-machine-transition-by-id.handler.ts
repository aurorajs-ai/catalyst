/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsStateMachineTransition,
  ToolsUpdateStateMachineTransitionByIdInput,
} from '@api/graphql.js';
import { toolsStateMachineBadRequest } from '@app/tools/shared/index.js';
import { ToolsFindStateMachineStateByIdService } from '@app/tools/state-machine-state/index.js';
import { ToolsFindStateMachineTransitionByIdService } from '@app/tools/state-machine-transition/application/find/tools-find-state-machine-transition-by-id.service.js';
import { ToolsUpdateStateMachineTransitionByIdService } from '@app/tools/state-machine-transition/application/update/tools-update-state-machine-transition-by-id.service.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateStateMachineTransitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateStateMachineTransitionByIdService,
    private readonly findByIdService: ToolsFindStateMachineTransitionByIdService,
    // #region customizations
    private readonly stateFindByIdService: ToolsFindStateMachineStateByIdService,
    // #endregion
  ) {}

  @EmitEvent('tools.stateMachineTransition.updated')
  @ApplySchema({ schema: ToolsStateMachineTransitionFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateStateMachineTransitionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition> {
    const stateMachineTransition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransition) {
      throw new NotFoundException(`ToolsStateMachineTransition with id: ${payload.id}, not found`);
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
        throw toolsStateMachineBadRequest(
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
    // cliter/harness-rules/persistence-integrity.md.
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
