// Leaf imports, not the module barrels: see the note in the write plan executor.
import type { AutomationSaveRulesEngineDefinitionInput } from '@api/graphql.js';
import { AutomationGetRulesEngineActionTypesService } from '@app/automation/rules-engine-action-type/application/get/automation-get-rules-engine-action-types.service.js';
import { AutomationFindRulesEngineEntityByIdService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationGetRulesEngineFieldsService } from '@app/automation/rules-engine-field/application/get/automation-get-rules-engine-fields.service.js';
import { AutomationGetRulesEngineOperatorsService } from '@app/automation/rules-engine-operator/application/get/automation-get-rules-engine-operators.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
  type AutomationRulesEngineOptionsResolver,
  type AutomationRulesEngineParameterType,
  type AutomationRulesEngineValueKind,
  type AutomationRulesEngineValueType,
} from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';
import type {
  AutomationRulesEngineOptionsTarget,
  AutomationRulesEngineValidationCatalog,
} from '../functions/automation-rules-engine-definition-validation.function.js';
import type { AutomationRulesEnginePersistedDefinition } from '../functions/automation-rules-engine-definition.types.js';
import { automationStateMachineBadRequest } from '../functions/automation-state-machine-bad-request.function.js';
import { AutomationRulesEngineRegistryService } from './automation-rules-engine-registry.service.js';
import { AutomationRulesEngineStateCodeOptionsService } from './automation-rules-engine-state-code-options.service.js';

/** The engine fixes the page size of every options resolver (design D5). */
const OPTIONS_LIMIT = 50;

const unique = (ids: (string | null | undefined)[]): string[] => [
  ...new Set(ids.filter((id): id is string => !!id)),
];

/**
 * Reads what the save validation needs: the catalog rows the payload's columns name, and the lookup
 * of option codes through the in-memory registry. Read through the save's transaction handle.
 */
@Injectable()
export class AutomationRulesEngineDefinitionCatalogService {
  constructor(
    private readonly findEntityByIdService: AutomationFindRulesEngineEntityByIdService,
    private readonly getFieldsService: AutomationGetRulesEngineFieldsService,
    private readonly getOperatorsService: AutomationGetRulesEngineOperatorsService,
    private readonly getActionTypesService: AutomationGetRulesEngineActionTypesService,
    private readonly registry: AutomationRulesEngineRegistryService,
    private readonly stateCodeOptionsService: AutomationRulesEngineStateCodeOptionsService,
  ) {}

  async main(
    desired: AutomationSaveRulesEngineDefinitionInput,
    persisted: AutomationRulesEnginePersistedDefinition | null,
    handlerMeta: HandlerMeta,
  ): Promise<AutomationRulesEngineValidationCatalog> {
    const entity = await this.findEntityByIdService.main(desired.entityId, undefined, handlerMeta);

    if (!entity) {
      throw automationStateMachineBadRequest(
        'rulesEngineOptionsEntityUnknown',
        `Rules engine entity ${desired.entityId} does not exist`,
        { entityId: desired.entityId },
      );
    }

    const fieldIds = unique(desired.columns.map((column) => column.fieldId));
    const operatorIds = unique(desired.columns.map((column) => column.operatorId));
    const actionTypeIds = unique(desired.columns.map((column) => column.actionTypeId));
    const [fields, operators, actionTypes] = await Promise.all([
      this.findByIds(this.getFieldsService, fieldIds, handlerMeta),
      this.findByIds(this.getOperatorsService, operatorIds, handlerMeta),
      this.findByIds(this.getActionTypesService, actionTypeIds, handlerMeta),
    ]);

    return {
      entityId: desired.entityId,
      fields: new Map(
        fields.map((field) => [
          field.id,
          {
            id: field.id,
            entityId: field.entityId,
            code: field.code,
            valueType: field.valueType as AutomationRulesEngineValueType,
          },
        ]),
      ),
      operators: new Map(
        operators.map((operator) => [
          operator.id,
          {
            id: operator.id,
            code: operator.code,
            valueKind: operator.valueKind as AutomationRulesEngineValueKind,
            valueTypes: operator.valueTypes as AutomationRulesEngineValueType[],
          },
        ]),
      ),
      actionTypes: new Map(
        actionTypes.map((actionType) => [
          actionType.id,
          {
            id: actionType.id,
            entityId: actionType.entityId,
            code: actionType.code,
            parameters: (actionType.parameters ?? null) as
              | {
                  code: string;
                  label: string;
                  type: AutomationRulesEngineParameterType;
                  required: boolean;
                }[]
              | null,
          },
        ]),
      ),
      persistedColumnKinds: new Map(
        (persisted?.columns ?? []).map((column) => [column.id, column.kind]),
      ),
      findOptionCodes: async (target, codes) => {
        const resolver = this.resolverOf(entity.entityType, target);
        const options = await resolver({ codes, limit: OPTIONS_LIMIT });

        // Only the codes matter to the validation; whatever else a resolver returns stays here.
        return options.map((option) => option.code);
      },
    };
  }

  /** One query per catalog table, skipped when the payload names no row of it. */
  private async findByIds<T>(
    service: {
      main(query: QueryStatement, constraint: QueryStatement, meta: HandlerMeta): Promise<T[]>;
    },
    ids: string[],
    handlerMeta: HandlerMeta,
  ): Promise<T[]> {
    if (ids.length === 0) {
      return [];
    }

    return service.main({ where: { id: { in: ids } } }, {}, handlerMeta);
  }

  private resolverOf(
    entityType: string,
    target: AutomationRulesEngineOptionsTarget,
  ): AutomationRulesEngineOptionsResolver {
    const declaration = this.registry.findEntity(entityType);
    const code = target.type === 'field' ? target.fieldCode : target.actionTypeCode;
    const notRegistered = () =>
      automationStateMachineBadRequest(
        'rulesEngineOptionsNotRegistered',
        `"${code}" of "${entityType}" is not registered in the running application`,
        { entityType, code },
      );

    if (target.type === 'field') {
      const options = declaration?.fields.find((field) => field.code === target.fieldCode)?.options;

      if (!options) {
        throw notRegistered();
      }

      return options;
    }

    if (target.actionTypeCode === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE) {
      if (!declaration?.stateMachines) {
        throw notRegistered();
      }

      const fields = declaration.stateMachines.map((binding) => binding.field);

      return (query) => this.stateCodeOptionsService.main(entityType, fields, query);
    }

    const options = declaration?.actions
      .find((action) => action.code === target.actionTypeCode)
      ?.parameters?.find((parameter) => parameter.code === target.parameterCode)?.options;

    if (!options) {
      throw notRegistered();
    }

    return options;
  }
}
