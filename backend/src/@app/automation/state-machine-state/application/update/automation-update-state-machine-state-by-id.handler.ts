/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationStateMachineState,
  AutomationUpdateStateMachineStateByIdInput,
} from '@api/graphql.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/index.js';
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
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateStateMachineStateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateStateMachineStateByIdService,
    private readonly findByIdService: AutomationFindStateMachineStateByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
    // #region customizations
    private readonly getService: AutomationGetStateMachineStatesService,
    private readonly categoryFindByIdService: AutomationFindStateMachineCategoryByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    // #endregion
  ) {}

  @EmitEvent('automation.stateMachineState.updated')
  @ApplySchema({ schema: AutomationStateMachineStateFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateStateMachineStateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineState> {
    const stateMachineState = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`AutomationStateMachineState with id: ${payload.id}, not found`);
    }

    // #region customizations
    // Guards compare against the PERSISTED row, so an update that echoes an unchanged value is
    // accepted (same rule as the custom-field immutability guards).
    if (payload.categoryId !== undefined && payload.categoryId !== stateMachineState.categoryId) {
      if (stateMachineState.isMinimum) {
        throw automationStateMachineBadRequest(
          'stateMachineMinimumCategoryImmutable',
          `The category of the minimum state "${stateMachineState.code}" cannot be changed`,
          { code: stateMachineState.code },
        );
      }

      const category = await this.categoryFindByIdService.main(payload.categoryId, {}, handlerMeta);

      if (category?.machineId !== stateMachineState.machineId) {
        throw automationStateMachineBadRequest(
          'stateMachineCategoryForeign',
          `Category ${payload.categoryId} does not belong to machine ${stateMachineState.machineId}`,
          { categoryId: payload.categoryId, machineId: stateMachineState.machineId },
        );
      }
    }

    // A machine always keeps exactly one initial state: the current one cannot be unflagged, the
    // way to move the flag is to mark another state as initial.
    if (payload.isInitial === false && stateMachineState.isInitial) {
      throw automationStateMachineBadRequest(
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
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, stateMachineState);
    if (payload.nameI18n !== undefined) {
      await this.i18nService.assertActiveLocales(payload.nameI18n, 'nameI18n');
    }
    const i18nRecompute = {
      ...(payload.nameI18n !== undefined
        ? { nameI18nSearchText: this.i18nService.computeSearchText(payload.nameI18n) }
        : {}),
      ...(payload.nameI18n !== undefined
        ? {
            translatedLocales: [
              ...new Set(this.i18nService.computeTranslatedLocales(payload.nameI18n)),
            ],
          }
        : {}),
    };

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
          { ...dataToUpdate, ...i18nRecompute, id: payload.id },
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
        ...i18nRecompute,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
