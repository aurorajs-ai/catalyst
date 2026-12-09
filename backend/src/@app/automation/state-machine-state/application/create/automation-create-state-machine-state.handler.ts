/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationCreateStateMachineStateInput,
  AutomationStateMachineState,
} from '@api/graphql.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/index.js';
import { AutomationCreateStateMachineStateService } from '@app/automation/state-machine-state/application/create/automation-create-state-machine-state.service.js';
import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/application/find/automation-find-state-machine-state-by-id.service.js';
import { AutomationGetStateMachineStatesService } from '@app/automation/state-machine-state/application/get/automation-get-state-machine-states.service.js';
import { AutomationUpdateStateMachineStateByIdService } from '@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.service.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineStateHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineStateService,
    private readonly findByIdService: AutomationFindStateMachineStateByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
    // #region customizations
    private readonly updateByIdService: AutomationUpdateStateMachineStateByIdService,
    private readonly getService: AutomationGetStateMachineStatesService,
    private readonly categoryFindByIdService: AutomationFindStateMachineCategoryByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    // #endregion
  ) {}

  @EmitEvent('automation.stateMachineState.created')
  @ApplySchema({ schema: AutomationStateMachineStateFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineStateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineState> {
    await this.i18nService.assertActiveLocales(payload.nameI18n, 'nameI18n');
    const i18nRecompute = {
      nameI18nSearchText: this.i18nService.computeSearchText(payload.nameI18n),
      translatedLocales: [...new Set(this.i18nService.computeTranslatedLocales(payload.nameI18n))],
    };

    // #region customizations
    // A state's category must belong to the state's own machine. A missing category is treated
    // the same way: the foreign key would reject it later, but without a translated message.
    const category = await this.categoryFindByIdService.main(payload.categoryId, {}, handlerMeta);

    if (category?.machineId !== payload.machineId) {
      throw automationStateMachineBadRequest(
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

        await this.createService.main({ ...payload, ...i18nRecompute }, txHandlerMeta);
      });

      return await this.findByIdService.main(payload.id, {}, handlerMeta);
    }
    // #endregion

    await this.createService.main({ ...payload, ...i18nRecompute }, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
