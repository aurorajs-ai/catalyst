/**
 * Supplier-side adapter for the `IAutomationStateMachineRegistrar` port (add-configurable-state-machine,
 * design.md D4). Zero-leak variant: registered in `AutomationModule.providers`, so it injects the
 * generated services intra-module without exporting them.
 *
 * Ensure versus seed-once, all inside ONE transaction:
 * - the machine, each declared category and each declared minimum state are found by code and
 *   created when missing, on every boot. An existing row is never updated (this adapter injects no
 *   update service on purpose): label, name per locale, color and sort are client-owned once the row exists;
 * - `initialConfiguration` and the declared initial flag are written only on the boot that creates
 *   the machine, so a client-deleted seeded state is never resurrected and a minimum state added to
 *   the declaration later is created not initial (the machine already has its one initial state).
 *
 * Writes go through the generated create SERVICES, not the handlers: `isMinimum` is `readOnly`,
 * which handler sanitization rejects, and the machine and category API create is excluded.
 */
import {
  AutomationCreateStateMachineCategoryService,
  AutomationGetStateMachineCategoriesService,
} from '@app/automation/state-machine-category/index.js';
import {
  AutomationCreateStateMachineMachineService,
  AutomationFindStateMachineMachineService,
} from '@app/automation/state-machine-machine/index.js';
import {
  AutomationCreateStateMachineStateService,
  AutomationGetStateMachineStatesService,
} from '@app/automation/state-machine-state/index.js';
import { AutomationCreateStateMachineTransitionService } from '@app/automation/state-machine-transition/index.js';
import {
  CoreI18nEmbeddedService,
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AutomationStateMachineDeclaration,
  IAutomationStateMachineRegistrar,
} from '../ports/index.js';
import { assertValidAutomationStateMachineDeclaration } from './automation-state-machine-declaration.validator.js';

@Injectable()
export class AutomationStateMachineRegistrarAdapter implements IAutomationStateMachineRegistrar {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly findMachineService: AutomationFindStateMachineMachineService,
    private readonly getCategoriesService: AutomationGetStateMachineCategoriesService,
    private readonly getStatesService: AutomationGetStateMachineStatesService,
    private readonly createMachineService: AutomationCreateStateMachineMachineService,
    private readonly createCategoryService: AutomationCreateStateMachineCategoryService,
    private readonly createStateService: AutomationCreateStateMachineStateService,
    private readonly createTransitionService: AutomationCreateStateMachineTransitionService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  /**
   * @rule BR-AUTOMATION-STATE-MACHINE-009
   * @rule BR-AUTOMATION-STATE-MACHINE-010
   * @rule BR-AUTOMATION-STATE-MACHINE-008
   */
  async register(declaration: AutomationStateMachineDeclaration): Promise<void> {
    assertValidAutomationStateMachineDeclaration(declaration);

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { auditing: null, transaction: tx },
      };
      const { entityType, field } = declaration;

      const existingMachine = await this.findMachineService.main(
        { where: { entityType: { eq: entityType }, field: { eq: field } } },
        {},
        handlerMeta,
      );
      const isFirstBoot = !existingMachine;
      const machineId = existingMachine?.id ?? uuid();

      if (isFirstBoot) {
        await this.createMachineService.main(
          { id: machineId, entityType, field, label: declaration.label },
          handlerMeta,
        );
      }

      const existingCategories = isFirstBoot
        ? []
        : await this.getCategoriesService.main(
            { where: { machineId: { eq: machineId } } },
            {},
            handlerMeta,
          );
      const categoryIdByCode = new Map(existingCategories.map((c) => [c.code, c.id]));

      for (const category of declaration.categories) {
        if (categoryIdByCode.has(category.code)) continue;

        const id = uuid();
        await this.createCategoryService.main(
          { id, machineId, code: category.code, label: category.label, sort: category.sort },
          handlerMeta,
        );
        categoryIdByCode.set(category.code, id);
      }

      const existingStates = isFirstBoot
        ? []
        : await this.getStatesService.main(
            { where: { machineId: { eq: machineId } } },
            {},
            handlerMeta,
          );
      const stateIdByCode = new Map(existingStates.map((s) => [s.code, s.id]));

      const createState = async (
        state: AutomationStateMachineDeclaration['minimumStates'][number],
        isMinimum: boolean,
      ): Promise<void> => {
        const id = uuid();
        // The create SERVICE is called, not the handler, so the derived columns are computed here.
        const derivedNameColumns = {
          nameI18nSearchText: this.i18nService.computeSearchText(state.nameI18n),
          translatedLocales: this.i18nService.computeTranslatedLocales(state.nameI18n),
        };
        await this.createStateService.main(
          {
            id,
            machineId,
            categoryId: categoryIdByCode.get(state.categoryCode)!,
            code: state.code,
            nameI18n: state.nameI18n,
            ...derivedNameColumns,
            color: state.color,
            sort: state.sort,
            isMinimum,
            isInitial: isFirstBoot && Boolean(state.isInitial),
          },
          handlerMeta,
        );
        stateIdByCode.set(state.code, id);
      };

      for (const state of declaration.minimumStates) {
        if (!stateIdByCode.has(state.code)) await createState(state, true);
      }

      if (!isFirstBoot || !declaration.initialConfiguration) return;

      for (const state of declaration.initialConfiguration.states) {
        await createState(state, false);
      }

      for (const transition of declaration.initialConfiguration.transitions) {
        await this.createTransitionService.main(
          {
            id: uuid(),
            machineId,
            fromStateId: stateIdByCode.get(transition.fromCode)!,
            toStateId: stateIdByCode.get(transition.toCode)!,
            isAutomatic: transition.isAutomatic,
            roleIds: transition.roleIds,
          },
          handlerMeta,
        );
      }
    });
  }
}
