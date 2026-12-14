export type AutomationRulesEngineErrorCode =
  | 'FIELD_NOT_REGISTERED'
  | 'OPERATOR_NOT_REGISTERED'
  | 'ACTION_TYPE_NOT_REGISTERED'
  | 'FACT_RESOLUTION_FAILED'
  | 'LINE_FACT_NOT_A_LIST'
  | 'ACTION_FAILED'
  | 'ACTION_EXCLUDED';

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
  outcome: 'held' | 'not-held' | 'error';
  error?: AutomationRulesEngineError;
}

export interface AutomationRulesEngineActionResult {
  actionId: string;
  actionTypeCode: string;
  sort: number;
  parameters: Record<string, unknown>;
  /** `excluded`: never run, because a declared exclusion removed it; not a failure. */
  status: 'succeeded' | 'failed' | 'excluded';
  output?: Record<string, unknown>;
  error?: AutomationRulesEngineError;
}

export interface AutomationRulesEngineRuleResult {
  ruleId: string;
  /** Decision table the rule was generated from. */
  definitionId: string;
  /** Row of that table the rule was generated from. */
  definitionRowId: string;
  ruleName: string;
  priority: number;
  isMatched: boolean;
  conditions: AutomationRulesEngineConditionResult[];
  /** Empty when the rule did not match. */
  actions: AutomationRulesEngineActionResult[];
}

/**
 * What `evaluate` returns: rules in the order they were collected. The engine records the same
 * content as a decision row inside the evaluation's transaction.
 */
export interface AutomationRulesEngineEvaluationResult {
  entityType: string;
  itemId: string;
  rules: AutomationRulesEngineRuleResult[];
  /**
   * Value of every field resolved in the step, by a condition or by an action, by field code (a line
   * field holds the list of its positions). A field whose resolution failed is absent; one that
   * resolved to nothing is `null`. A condition result does not carry its fact: look it up here.
   */
  facts: Record<string, unknown>;
  /**
   * Id of the matched rule flagged to stop the evaluation, the last one collected: no later rule was
   * evaluated or is reported. `null` when every active rule was evaluated.
   */
  stoppedAtRuleId: string | null;
}

/** Who and what the evaluation is on behalf of; the engine records it in the decision. */
export interface AutomationRulesEngineEvaluationContext {
  /** The account that caused the evaluation; null when the system acted. */
  accountId: string | null;
}
