/**
 * Supplier-side adapter for the `IAutomationRulesEngineRegistrar` port (add-rules-engine, design.md
 * D5). Zero-leak variant: registered in `AutomationModule.providers`, so it injects the generated
 * services intra-module without exporting them.
 *
 * The catalog is ENSURED on every boot inside ONE transaction: the entity, its fields and its action
 * types are found by code and created when missing. An existing row is never updated or deleted
 * (this adapter injects no update or delete service on purpose): a client-edited label survives and
 * a code the declaration dropped stays in the catalog. The implementations then go to the in-memory
 * registry.
 *
 * Writes go through the generated create SERVICES, not the handlers: the public create of the
 * catalog modules is excluded, and `requiresValue` is `readOnly`, which handler sanitization rejects.
 */
import {
  AutomationCreateRulesEngineActionTypeService,
  AutomationGetRulesEngineActionTypesService,
} from '@app/automation/rules-engine-action-type/index.js';
import {
  AutomationCreateRulesEngineEntityService,
  AutomationFindRulesEngineEntityService,
} from '@app/automation/rules-engine-entity/index.js';
import {
  AutomationCreateRulesEngineFieldService,
  AutomationGetRulesEngineFieldsService,
} from '@app/automation/rules-engine-field/index.js';
import {
  AutomationCreateRulesEngineOperatorService,
  AutomationFindRulesEngineOperatorService,
} from '@app/automation/rules-engine-operator/index.js';
import { AutomationRulesEngineRegistryService } from '@app/automation/shared/index.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineItem,
  AutomationRulesEngineOperatorDeclaration,
  IAutomationRulesEngineRegistrar,
} from '../ports/index.js';
import {
  assertValidAutomationRulesEngineEntityDeclaration,
  assertValidAutomationRulesEngineOperatorDeclaration,
} from './automation-rules-engine-declaration.validator.js';
import { AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE } from './automation-rules-engine-move-to-state.constant.js';

@Injectable()
export class AutomationRulesEngineRegistrarAdapter implements IAutomationRulesEngineRegistrar {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly registry: AutomationRulesEngineRegistryService,
    private readonly findEntityService: AutomationFindRulesEngineEntityService,
    private readonly getFieldsService: AutomationGetRulesEngineFieldsService,
    private readonly getActionTypesService: AutomationGetRulesEngineActionTypesService,
    private readonly findOperatorService: AutomationFindRulesEngineOperatorService,
    private readonly createEntityService: AutomationCreateRulesEngineEntityService,
    private readonly createFieldService: AutomationCreateRulesEngineFieldService,
    private readonly createActionTypeService: AutomationCreateRulesEngineActionTypeService,
    private readonly createOperatorService: AutomationCreateRulesEngineOperatorService,
  ) {}

  async registerEntity<TItem extends AutomationRulesEngineItem>(
    declaration: AutomationRulesEngineEntityDeclaration<TItem>,
  ): Promise<void> {
    assertValidAutomationRulesEngineEntityDeclaration(declaration);
    this.registry.assertEntityNotRegistered(declaration.entityType);

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { auditing: null, transaction: tx },
      };
      const { entityType } = declaration;

      const existingEntity = await this.findEntityService.main(
        { where: { entityType: { eq: entityType } } },
        {},
        handlerMeta,
      );
      const entityId = existingEntity?.id ?? uuid();

      if (!existingEntity) {
        await this.createEntityService.main(
          { id: entityId, entityType, label: declaration.label },
          handlerMeta,
        );
      }

      const children = { where: { entityId: { eq: entityId } } };
      const existingFields = existingEntity
        ? await this.getFieldsService.main(children, {}, handlerMeta)
        : [];
      const existingFieldCodes = new Set(existingFields.map((field) => field.code));

      for (const field of declaration.fields) {
        if (existingFieldCodes.has(field.code)) continue;

        await this.createFieldService.main(
          { id: uuid(), entityId, code: field.code, label: field.label },
          handlerMeta,
        );
      }

      const existingActionTypes = existingEntity
        ? await this.getActionTypesService.main(children, {}, handlerMeta)
        : [];
      const existingActionTypeCodes = new Set(existingActionTypes.map((type) => type.code));
      const actionTypes = declaration.actions.map(({ code, label }) => ({ code, label }));

      if (declaration.stateMachine) {
        actionTypes.push({
          code: AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
          label: 'Move to state',
        });
      }

      for (const actionType of actionTypes) {
        if (existingActionTypeCodes.has(actionType.code)) continue;

        await this.createActionTypeService.main(
          { id: uuid(), entityId, code: actionType.code, label: actionType.label },
          handlerMeta,
        );
      }
    });

    this.registry.registerEntity(declaration);
  }

  async registerOperator(declaration: AutomationRulesEngineOperatorDeclaration): Promise<void> {
    assertValidAutomationRulesEngineOperatorDeclaration(declaration);
    this.registry.assertOperatorNotRegistered(declaration.code);

    const handlerMeta: HandlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: { auditing: null },
    };
    const existingOperator = await this.findOperatorService.main(
      { where: { code: { eq: declaration.code } } },
      {},
      handlerMeta,
    );

    if (!existingOperator) {
      await this.createOperatorService.main(
        {
          id: uuid(),
          code: declaration.code,
          label: declaration.label,
          requiresValue: declaration.requiresValue,
        },
        handlerMeta,
      );
    }

    this.registry.registerOperator(declaration);
  }
}
