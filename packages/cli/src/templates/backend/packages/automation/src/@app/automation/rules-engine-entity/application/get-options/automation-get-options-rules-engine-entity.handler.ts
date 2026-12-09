/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the whole body. The scaffold takes a QueryStatement
 * and returns entities; this operation takes AutomationGetOptionsRulesEngineEntityInput and
 * returns the options of one field or one action parameter.
 */
import {
  AutomationGetOptionsRulesEngineEntityInput,
  AutomationRulesEngineOption,
} from '@api/graphql.js';
import { AutomationFindRulesEngineActionTypeService } from '@app/automation/rules-engine-action-type/index.js';
import { AutomationFindRulesEngineFieldService } from '@app/automation/rules-engine-field/index.js';
import {
  AutomationRulesEngineRegistryService,
  AutomationRulesEngineStateCodeOptionsService,
  automationStateMachineBadRequest,
} from '@app/automation/shared/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_PARAMETERS,
  type AutomationRulesEngineOptionsResolver,
} from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';
import { AutomationFindRulesEngineEntityByIdService } from '../find/automation-find-rules-engine-entity-by-id.service.js';

/** The engine fixes the page size: a resolver may ignore it, so the handler also truncates. */
const OPTIONS_LIMIT = 50;

@Injectable()
export class AutomationGetOptionsRulesEngineEntityHandler {
  constructor(
    private readonly findEntityByIdService: AutomationFindRulesEngineEntityByIdService,
    private readonly findFieldService: AutomationFindRulesEngineFieldService,
    private readonly findActionTypeService: AutomationFindRulesEngineActionTypeService,
    private readonly registry: AutomationRulesEngineRegistryService,
    private readonly stateCodeOptionsService: AutomationRulesEngineStateCodeOptionsService,
  ) {}

  async main(
    payload: AutomationGetOptionsRulesEngineEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOption[]> {
    const { entityId, fieldCode, actionTypeCode, parameterCode } = payload;
    const isField = !!fieldCode && !actionTypeCode && !parameterCode;
    const isParameter = !fieldCode && !!actionTypeCode && !!parameterCode;

    if (!isField && !isParameter) {
      throw automationStateMachineBadRequest(
        'rulesEngineOptionsTargetInvalid',
        'Exactly one target is required: a field, or an action type with one of its parameters',
        { entityId },
      );
    }

    const entity = await this.findEntityByIdService.main(entityId, undefined, handlerMeta);

    if (!entity) {
      throw automationStateMachineBadRequest(
        'rulesEngineOptionsEntityUnknown',
        `Rules engine entity ${entityId} does not exist`,
        { entityId },
      );
    }

    const resolver = isField
      ? await this.fieldResolver(entity, fieldCode!, handlerMeta)
      : await this.parameterResolver(entity, actionTypeCode!, parameterCode!, handlerMeta);

    // An empty list of codes asks for nothing; a resolver could read it as "no filter".
    if (payload.codes?.length === 0) {
      return [];
    }

    const options = await resolver({
      search: payload.search ?? undefined,
      codes: payload.codes ?? undefined,
      limit: OPTIONS_LIMIT,
    });

    // Only `{ code, label }` leaves: whatever else a resolver returns stays in the consumer.
    return options.slice(0, OPTIONS_LIMIT).map(({ code, label }) => ({ code, label }));
  }

  private async fieldResolver(
    entity: { id: string; entityType: string },
    fieldCode: string,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOptionsResolver> {
    const field = await this.findFieldService.main(
      { where: { entityId: { eq: entity.id }, code: { eq: fieldCode } } },
      undefined,
      handlerMeta,
    );

    if (!field) {
      throw automationStateMachineBadRequest(
        'rulesEngineOptionsFieldUnknown',
        `Field "${fieldCode}" does not belong to entity ${entity.id}`,
        { entityId: entity.id, fieldCode },
      );
    }

    const declared = this.registry
      .findEntity(entity.entityType)
      ?.fields.find((candidate) => candidate.code === fieldCode);

    if (!declared) {
      throw this.notRegistered(entity.entityType, fieldCode);
    }

    if (!declared.options) {
      throw this.withoutOptions(fieldCode, declared.valueType);
    }

    return declared.options;
  }

  private async parameterResolver(
    entity: { id: string; entityType: string },
    actionTypeCode: string,
    parameterCode: string,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOptionsResolver> {
    const actionType = await this.findActionTypeService.main(
      { where: { entityId: { eq: entity.id }, code: { eq: actionTypeCode } } },
      undefined,
      handlerMeta,
    );

    if (!actionType) {
      throw automationStateMachineBadRequest(
        'rulesEngineOptionsActionTypeUnknown',
        `Action type "${actionTypeCode}" does not belong to entity ${entity.id}`,
        { entityId: entity.id, actionTypeCode },
      );
    }

    const declaration = this.registry.findEntity(entity.entityType);
    const isMoveToState = actionTypeCode === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE;
    const declaredAction = declaration?.actions.find(
      (candidate) => candidate.code === actionTypeCode,
    );
    const parameters = isMoveToState
      ? declaration?.stateMachines
        ? AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_PARAMETERS
        : undefined
      : declaredAction && (declaredAction.parameters ?? []);

    if (!parameters) {
      throw this.notRegistered(entity.entityType, actionTypeCode);
    }

    const parameter = parameters.find((candidate) => candidate.code === parameterCode);

    if (!parameter) {
      throw automationStateMachineBadRequest(
        'rulesEngineOptionsParameterUnknown',
        `Action type "${actionTypeCode}" declares no parameter "${parameterCode}"`,
        { actionTypeCode, parameterCode },
      );
    }

    if (isMoveToState) {
      const fields = declaration!.stateMachines!.map((binding) => binding.field);

      return (query) => this.stateCodeOptionsService.main(entity.entityType, fields, query);
    }

    if (!parameter.options) {
      throw this.withoutOptions(parameterCode, parameter.type);
    }

    return parameter.options;
  }

  private notRegistered(entityType: string, code: string) {
    return automationStateMachineBadRequest(
      'rulesEngineOptionsNotRegistered',
      `"${code}" of "${entityType}" is not registered in the running application`,
      { entityType, code },
    );
  }

  private withoutOptions(code: string, type: string) {
    return automationStateMachineBadRequest(
      'rulesEngineOptionsTypeWithoutOptions',
      `"${code}" is of type ${type} and offers no options`,
      { code, type },
    );
  }
}
