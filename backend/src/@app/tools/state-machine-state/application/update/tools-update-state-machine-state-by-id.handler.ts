/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState, ToolsUpdateStateMachineStateByIdInput } from '@api/graphql.js';
import { toolsStateMachineBadRequest } from '@app/tools/shared/index.js';
import { ToolsFindStateMachineCategoryByIdService } from '@app/tools/state-machine-category/index.js';
import { ToolsFindStateMachineStateByIdService } from '@app/tools/state-machine-state/application/find/tools-find-state-machine-state-by-id.service.js';
import { ToolsGetStateMachineStatesService } from '@app/tools/state-machine-state/application/get/tools-get-state-machine-states.service.js';
import { ToolsUpdateStateMachineStateByIdService } from '@app/tools/state-machine-state/application/update/tools-update-state-machine-state-by-id.service.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateStateMachineStateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateStateMachineStateByIdService,
    private readonly findByIdService: ToolsFindStateMachineStateByIdService,
    // #region customizations
    private readonly getService: ToolsGetStateMachineStatesService,
    private readonly categoryFindByIdService: ToolsFindStateMachineCategoryByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    // #endregion
  ) {}

  @EmitEvent('tools.stateMachineState.updated')
  @ApplySchema({ schema: ToolsStateMachineStateFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateStateMachineStateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineState> {
    const stateMachineState = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`ToolsStateMachineState with id: ${payload.id}, not found`);
    }

    // #region customizations
    // Guards compare against the PERSISTED row, so an update that echoes an unchanged value is
    // accepted (same rule as the custom-field immutability guards).
    if (payload.categoryId !== undefined && payload.categoryId !== stateMachineState.categoryId) {
      if (stateMachineState.isMinimum) {
        throw toolsStateMachineBadRequest(
          'stateMachineMinimumCategoryImmutable',
          `The category of the minimum state "${stateMachineState.code}" cannot be changed`,
          { code: stateMachineState.code },
        );
      }

      const category = await this.categoryFindByIdService.main(payload.categoryId, {}, handlerMeta);

      if (category?.machineId !== stateMachineState.machineId) {
        throw toolsStateMachineBadRequest(
          'stateMachineCategoryForeign',
          `Category ${payload.categoryId} does not belong to machine ${stateMachineState.machineId}`,
          { categoryId: payload.categoryId, machineId: stateMachineState.machineId },
        );
      }
    }

    // A machine always keeps exactly one initial state: the current one cannot be unflagged, the
    // way to move the flag is to mark another state as initial.
    if (payload.isInitial === false && stateMachineState.isInitial) {
      throw toolsStateMachineBadRequest(
        'stateMachineInitialCannotBeUnflagged',
        `The state "${stateMachineState.code}" is the initial state of its machine and cannot be unflagged`,
        { code: stateMachineState.code },
      );
    }

    const flagsAsInitial = payload.isInitial === true && !stateMachineState.isInitial;
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, stateMachineState);

    // #region customizations
    if (flagsAsInitial) {
      // Unflag the previous initial state and flag this one in the same transaction.
      await this.db.transaction(async (tx) => {
        const txHandlerMeta: HandlerMeta = {
          ...handlerMeta,
          repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
        };
        const previousInitialStates = await this.getService.main(
          { where: { machineId: { eq: stateMachineState.machineId }, isInitial: { eq: true } } },
          {},
          txHandlerMeta,
        );

        for (const previousInitialState of previousInitialStates) {
          await this.updateByIdService.main(
            { id: previousInitialState.id, isInitial: false },
            undefined,
            txHandlerMeta,
          );
        }

        await this.updateByIdService.main(
          { ...dataToUpdate, id: payload.id },
          constraint,
          txHandlerMeta,
        );
      });

      return await this.findByIdService.main(payload.id, constraint, handlerMeta);
    }
    // #endregion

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
