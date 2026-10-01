import { automationStateMachineBadRequest } from './automation-state-machine-bad-request.function.js';

export interface AutomationRulesEngineConditionGuardInput {
  ruleId: string;
  ruleEntityId?: string | null;
  fieldId: string;
  fieldEntityId?: string | null;
  operator?: { code: string; requiresValue: boolean } | null;
  value?: string | null;
}

/**
 * Save-time invariants of a condition, judged on the row as it will be after the write: its field
 * belongs to the entity of its rule, and it carries a value exactly when its operator takes one
 * (an empty string counts as no value). A missing rule, field or operator is left to the foreign
 * key, which rejects it.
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

  const hasValue = input.value !== undefined && input.value !== null && input.value !== '';

  if (input.operator.requiresValue && !hasValue) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionValueRequired',
      `The operator ${input.operator.code} requires a value`,
      { operatorCode: input.operator.code },
    );
  }

  if (!input.operator.requiresValue && hasValue) {
    throw automationStateMachineBadRequest(
      'rulesEngineConditionValueForbidden',
      `The operator ${input.operator.code} takes no value`,
      { operatorCode: input.operator.code },
    );
  }
}
