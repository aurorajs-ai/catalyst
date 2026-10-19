import {
  AUTOMATION_RULES_ENGINE_VALUE_KIND,
  type AutomationRulesEngineValueKind,
} from '@bridges/automation/rules-engine/index.js';
import { automationStateMachineBadRequest } from './automation-state-machine-bad-request.function.js';

export interface AutomationRulesEngineConditionGuardInput {
  ruleId: string;
  ruleEntityId?: string | null;
  fieldId: string;
  fieldEntityId?: string | null;
  operator?: { code: string; valueKind: AutomationRulesEngineValueKind } | null;
  value?: string | null;
  values?: readonly string[] | null;
}

/**
 * Save-time invariants of a condition, judged on the row as it will be after the write: its field
 * belongs to the entity of its rule, and it carries exactly what its operator's `valueKind` asks
 * for: a `value` (`SINGLE`), a `values` list (`LIST`) or neither (`NONE`). An empty string counts as
 * no value and a list counts as present only with one element. A missing rule, field or operator is
 * left to the foreign key, which rejects it.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-017
 */
export function assertAutomationRulesEngineCondition(
  input: AutomationRulesEngineConditionGuardInput,
): void {
  if (input.fieldEntityId !== input.ruleEntityId) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionFieldForeign',
      `Field ${input.fieldId} does not belong to the entity of rule ${input.ruleId}`,
      { fieldId: input.fieldId, ruleId: input.ruleId },
    );
  }

  if (!input.operator) {
    return;
  }

  const { code: operatorCode, valueKind } = input.operator;
  const params = { operatorCode };
  const hasValue = input.value !== undefined && input.value !== null && input.value !== '';
  const isList = Array.isArray(input.values);
  // REST has no type pipe: anything sent as `values` that is not a list still counts as sent, so it
  // is forbidden where no list is taken and never satisfies an operator that takes one.
  const hasValues = isList
    ? input.values!.length > 0
    : input.values !== undefined && input.values !== null;
  const takesValue = valueKind === AUTOMATION_RULES_ENGINE_VALUE_KIND.SINGLE;
  const takesValues = valueKind === AUTOMATION_RULES_ENGINE_VALUE_KIND.LIST;

  if (takesValue && !hasValue) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionValueRequired',
      `The operator ${operatorCode} requires a value`,
      params,
    );
  }

  if (takesValues && !(isList && hasValues)) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionValuesRequired',
      `The operator ${operatorCode} requires a list of values with at least one element`,
      params,
    );
  }

  if (!takesValue && hasValue) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionValueForbidden',
      `The operator ${operatorCode} takes no value`,
      params,
    );
  }

  if (!takesValues && hasValues) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionValuesForbidden',
      `The operator ${operatorCode} takes no list of values`,
      params,
    );
  }
}
