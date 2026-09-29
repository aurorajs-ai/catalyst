/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsCreateStateMachineStateInput, ToolsStateMachineState } from '@api/graphql.js';
import { toolsStateMachineBadRequest } from '@app/tools/shared/index.js';
import { ToolsFindStateMachineCategoryByIdService } from '@app/tools/state-machine-category/index.js';
import { ToolsCreateStateMachineStateService } from '@app/tools/state-machine-state/application/create/tools-create-state-machine-state.service.js';
import { ToolsFindStateMachineStateByIdService } from '@app/tools/state-machine-state/application/find/tools-find-state-machine-state-by-id.service.js';
import { ToolsGetStateMachineStatesService } from '@app/tools/state-machine-state/application/get/tools-get-state-machine-states.service.js';
import { ToolsUpdateStateMachineStateByIdService } from '@app/tools/state-machine-state/application/update/tools-update-state-machine-state-by-id.service.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineStateHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineStateService,
    private readonly findByIdService: ToolsFindStateMachineStateByIdService,
    // #region customizations
    private readonly updateByIdService: ToolsUpdateStateMachineStateByIdService,
    private readonly getService: ToolsGetStateMachineStatesService,
    private readonly categoryFindByIdService: ToolsFindStateMachineCategoryByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    // #endregion
  ) {}

  @EmitEvent('tools.stateMachineState.created')
  @ApplySchema({ schema: ToolsStateMachineStateFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineStateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineState> {
    // #region customizations
    // A state's category must belong to the state's own machine. A missing category is treated
    // the same way: the foreign key would reject it later, but without a translated message.
    const category = await this.categoryFindByIdService.main(payload.categoryId, {}, handlerMeta);

    if (category?.machineId !== payload.machineId) {
      throw toolsStateMachineBadRequest(
        'stateMachineCategoryForeign',
        `Category ${payload.categoryId} does not belong to machine ${payload.machineId}`,
        { categoryId: payload.categoryId, machineId: payload.machineId },
      );
    }

    if (payload.isInitial) {
      // Exactly one initial state per machine: unflag the previous one and create the new one in
      // the same transaction. Unflag first — a reject-only rule would deadlock, since flagging
      // first leaves two initial states mid-write.
      await this.db.transaction(async (tx) => {
        const txHandlerMeta: HandlerMeta = {
          ...handlerMeta,
          repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
        };
        const previousInitialStates = await this.getService.main(
          { where: { machineId: { eq: payload.machineId }, isInitial: { eq: true } } },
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

        await this.createService.main(payload, txHandlerMeta);
      });

      return await this.findByIdService.main(payload.id, {}, handlerMeta);
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
