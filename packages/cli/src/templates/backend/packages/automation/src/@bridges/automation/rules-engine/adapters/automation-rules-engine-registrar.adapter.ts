/**
 * Supplier-side adapter for the `IAutomationRulesEngineRegistrar` port (add-rules-engine, design.md
 * D5). Zero-leak variant: registered in `AutomationModule.providers`, so it injects the generated
 * services intra-module without exporting them.
 *
 * The catalog is ENSURED on every boot: the entity, its fields and its action types are found by
 * code and created when missing. `registerEntity` does it inside ONE transaction, serialized across
 * concurrent boots (several instances, parallel e2e files) by a transaction-scoped advisory lock
 * taken before the first read, so a later boot sees what the earlier one committed;
 * `registerOperator` takes no lock. For an existing field or action type it syncs
 * only the metadata the code owns (the field's `valueType` and `isLine`, the action type's
 * `parameters`, the operator's `valueKind` and `valueTypes`), and only when it differs from the declaration. It never
 * touches a label and never deletes a row, so a client-edited label survives and a code the
 * declaration dropped stays in the catalog with its last metadata. The implementations then go to
 * the in-memory registry.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-024
 *
 * Writes go through the generated SERVICES, not the handlers: the public create of the catalog
 * modules is excluded, and `valueKind`, `valueTypes`, `isLine`, `valueType` and `parameters` are `readOnly`, which
 * handler sanitization rejects.
 */
import {
  AutomationRulesEngineActionType,
  AutomationRulesEngineField,
  AutomationRulesEngineFieldValueTypeEnum,
  AutomationRulesEngineOperator,
  AutomationRulesEngineOperatorValueKindEnum,
} from '@api/graphql.js';
import {
  AutomationCreateRulesEngineActionTypeService,
  AutomationGetRulesEngineActionTypesService,
  AutomationUpdateRulesEngineActionTypeByIdService,
} from '@app/automation/rules-engine-action-type/index.js';
import {
  AutomationCreateRulesEngineEntityService,
  AutomationFindRulesEngineEntityService,
} from '@app/automation/rules-engine-entity/index.js';
import {
  AutomationCreateRulesEngineFieldService,
  AutomationGetRulesEngineFieldsService,
  AutomationUpdateRulesEngineFieldByIdService,
} from '@app/automation/rules-engine-field/index.js';
import {
  AutomationCreateRulesEngineOperatorService,
  AutomationFindRulesEngineOperatorService,
  AutomationUpdateRulesEngineOperatorByIdService,
} from '@app/automation/rules-engine-operator/index.js';
import { AutomationRulesEngineRegistryService } from '@app/automation/shared/index.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  Obj,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import {
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_PARAMETERS,
  type AutomationRulesEngineActionParameterDeclaration,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineItem,
  type AutomationRulesEngineOperatorDeclaration,
  type IAutomationRulesEngineRegistrar,
} from '../ports/index.js';
import {
  assertValidAutomationRulesEngineEntityDeclaration,
  assertValidAutomationRulesEngineOperatorDeclaration,
} from './automation-rules-engine-declaration.validator.js';

/** `DrizzleDatabaseLike` does not declare raw `execute`, which the advisory lock needs on the tx. */
interface AutomationRulesEngineRegistrarConnection {
  transaction<T>(
    callback: (tx: DrizzleDatabaseLike & { execute(query: SQL): Promise<unknown> }) => Promise<T>,
  ): Promise<T>;
}

/** Serializes concurrent boots (several instances, parallel e2e files) over the same catalog. */
const AUTOMATION_RULES_ENGINE_REGISTRAR_LOCK_ID = 604815273;

/** What the catalog stores of a parameter: the declaration without its options resolver. */
const toStoredParameters = (
  parameters: AutomationRulesEngineActionParameterDeclaration[] | undefined,
): Record<string, unknown>[] | null =>
  parameters?.length
    ? parameters.map(({ code, label, type, required }) => ({ code, label, type, required }))
    : null;

@Injectable()
export class AutomationRulesEngineRegistrarAdapter implements IAutomationRulesEngineRegistrar {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: AutomationRulesEngineRegistrarConnection,
    private readonly registry: AutomationRulesEngineRegistryService,
    private readonly findEntityService: AutomationFindRulesEngineEntityService,
    private readonly getFieldsService: AutomationGetRulesEngineFieldsService,
    private readonly getActionTypesService: AutomationGetRulesEngineActionTypesService,
    private readonly findOperatorService: AutomationFindRulesEngineOperatorService,
    private readonly createEntityService: AutomationCreateRulesEngineEntityService,
    private readonly createFieldService: AutomationCreateRulesEngineFieldService,
    private readonly createActionTypeService: AutomationCreateRulesEngineActionTypeService,
    private readonly createOperatorService: AutomationCreateRulesEngineOperatorService,
    private readonly updateFieldService: AutomationUpdateRulesEngineFieldByIdService,
    private readonly updateActionTypeService: AutomationUpdateRulesEngineActionTypeByIdService,
    private readonly updateOperatorService: AutomationUpdateRulesEngineOperatorByIdService,
  ) {}

  /** @rule BR-AUTOMATION-RULES-ENGINE-024 */
  async registerEntity<TItem extends AutomationRulesEngineItem>(
    declaration: AutomationRulesEngineEntityDeclaration<TItem>,
  ): Promise<void> {
    assertValidAutomationRulesEngineEntityDeclaration(declaration);
    this.registry.assertEntityNotRegistered(declaration.entityType);

    await this.db.transaction(async (tx) => {
      // Blocking (not `try`): a concurrent boot waits, then reads the rows the first one committed
      // and still completes its own work. Released automatically at commit or rollback.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(${AUTOMATION_RULES_ENGINE_REGISTRAR_LOCK_ID})`,
      );

      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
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
      const existingFieldsByCode = new Map(existingFields.map((field) => [field.code, field]));

      for (const field of declaration.fields) {
        const existing = existingFieldsByCode.get(field.code);

        if (!existing) {
          await this.createFieldService.main(
            {
              id: uuid(),
              entityId,
              code: field.code,
              label: field.label,
              valueType: field.valueType as AutomationRulesEngineFieldValueTypeEnum,
              isLine: field.isLine ?? false,
            },
            handlerMeta,
          );
          continue;
        }

        // HR-PERSISTENCE-001: the label is deliberately absent, so it can never be overwritten.
        const delta = Obj.diffAtomic<Partial<AutomationRulesEngineField>>(
          {
            valueType: field.valueType as AutomationRulesEngineFieldValueTypeEnum,
            isLine: field.isLine ?? false,
          },
          existing,
        );

        if (Object.keys(delta).length > 0) {
          await this.updateFieldService.main({ id: existing.id, ...delta }, {}, handlerMeta);
        }
      }

      const existingActionTypes = existingEntity
        ? await this.getActionTypesService.main(children, {}, handlerMeta)
        : [];
      const existingActionTypesByCode = new Map(
        existingActionTypes.map((type) => [type.code, type]),
      );
      const actionTypes = declaration.actions.map(({ code, label, parameters }) => ({
        code,
        label,
        parameters: toStoredParameters(parameters),
      }));

      if (declaration.stateMachines) {
        actionTypes.push({
          code: AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
          label: 'Move to state',
          parameters: toStoredParameters(AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_PARAMETERS),
        });
      }

      for (const actionType of actionTypes) {
        const existing = existingActionTypesByCode.get(actionType.code);

        if (!existing) {
          await this.createActionTypeService.main(
            { id: uuid(), entityId, ...actionType },
            handlerMeta,
          );
          continue;
        }

        const delta = Obj.diffAtomic<Partial<AutomationRulesEngineActionType>>(
          { parameters: actionType.parameters },
          existing,
        );

        if (Object.keys(delta).length > 0) {
          await this.updateActionTypeService.main({ id: existing.id, ...delta }, {}, handlerMeta);
        }
      }
    });

    this.registry.registerEntity(declaration);
  }

  /** @rule BR-AUTOMATION-RULES-ENGINE-024 */
  async registerOperator(declaration: AutomationRulesEngineOperatorDeclaration): Promise<void> {
    assertValidAutomationRulesEngineOperatorDeclaration(declaration);
    this.registry.assertOperatorNotRegistered(declaration.code);

    const handlerMeta: HandlerMeta = {
      timezone: process.env.TZ,
    };
    const existingOperator = await this.findOperatorService.main(
      { where: { code: { eq: declaration.code } } },
      {},
      handlerMeta,
    );

    const valueKind = declaration.valueKind as AutomationRulesEngineOperatorValueKindEnum;
    const { valueTypes } = declaration;

    if (!existingOperator) {
      await this.createOperatorService.main(
        { id: uuid(), code: declaration.code, label: declaration.label, valueKind, valueTypes },
        handlerMeta,
      );
    } else {
      // HR-PERSISTENCE-001: the label is deliberately absent, so it can never be overwritten.
      const delta = Obj.diffAtomic<Partial<AutomationRulesEngineOperator>>(
        { valueKind, valueTypes },
        existingOperator,
      );

      if (Object.keys(delta).length > 0) {
        await this.updateOperatorService.main(
          { id: existingOperator.id, ...delta },
          {},
          handlerMeta,
        );
      }
    }

    this.registry.registerOperator(declaration);
  }
}
