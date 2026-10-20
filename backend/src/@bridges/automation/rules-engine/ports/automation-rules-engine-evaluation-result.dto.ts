export type AutomationRulesEngineErrorCode =
  | 'FIELD_NOT_REGISTERED'
  | 'OPERATOR_NOT_REGISTERED'
  | 'ACTION_TYPE_NOT_REGISTERED'
  | 'FACT_RESOLUTION_FAILED'
  | 'LINE_FACT_NOT_A_LIST'
  | 'ACTION_FAILED';

export interface AutomationRulesEngineError {
  code: AutomationRulesEngineErrorCode;
  message: string;
}

export interface AutomationRulesEngineConditionResult {
  conditionId: string;
  fieldCode: string;
  operatorCode: string;
  value: string | null;
  values: readonly string[] | null;
  /** For a line field, the list of positions the operator was applied to. */
  fact?: unknown;
  outcome: 'held' | 'not-held' | 'error';
  error?: AutomationRulesEngineError;
}

export interface AutomationRulesEngineActionResult {
  actionId: string;
  actionTypeCode: string;
  sort: number;
  parameters: Record<string, unknown>;
  status: 'succeeded' | 'failed';
  output?: Record<string, unknown>;
  error?: AutomationRulesEngineError;
}

export interface AutomationRulesEngineRuleResult {
  ruleId: string;
  ruleName: string;
  priority: number;
  isMatched: boolean;
  conditions: AutomationRulesEngineConditionResult[];
  /** Empty when the rule did not match. */
  actions: AutomationRulesEngineActionResult[];
}

/** What `evaluate` returns: rules in the order they ran. The engine persists none of it. */
export interface AutomationRulesEngineEvaluationResult {
  entityType: string;
  itemId: string;
  rules: AutomationRulesEngineRuleResult[];
  /**
   * Id of the matched rule flagged to stop the evaluation, whose actions ran last: no later rule was
   * evaluated or is reported. `null` when every active rule was evaluated.
   */
  stoppedAtRuleId: string | null;
}
