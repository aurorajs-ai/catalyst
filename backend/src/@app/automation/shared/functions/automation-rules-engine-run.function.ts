import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineActionDeclaration,
  AutomationRulesEngineActionResult,
  AutomationRulesEngineConditionResult,
  AutomationRulesEngineError,
  AutomationRulesEngineEvaluationResult,
  AutomationRulesEngineFieldDeclaration,
  AutomationRulesEngineOperatorDeclaration,
  AutomationRulesEngineRuleResult,
} from '@bridges/automation/rules-engine/index.js';

export interface AutomationRulesEngineRunCondition {
  id: string;
  rowId: number;
  fieldCode: string;
  operatorCode: string;
  value: string | null;
  values: readonly string[] | null;
}

export interface AutomationRulesEngineRunAction {
  id: string;
  rowId: number;
  actionTypeCode: string;
  sort: number;
  parameters: Record<string, unknown>;
}

export interface AutomationRulesEngineRunRule {
  id: string;
  rowId: number;
  name: string;
  priority: number;
  /** A matched rule with this flag ends the evaluation once its actions have run. */
  isStopsEvaluation: boolean;
  conditions: AutomationRulesEngineRunCondition[];
  actions: AutomationRulesEngineRunAction[];
}

export interface AutomationRulesEngineRunInput<TItem extends { id: string }> {
  entityType: string;
  item: TItem;
  /** Active rules in any order: the run sorts them. */
  rules: AutomationRulesEngineRunRule[];
  /** Options of the run; they carry the transaction every fact is resolved with. */
  options: RepositoryOptions;
  findField(
    code: string,
  ): Pick<AutomationRulesEngineFieldDeclaration<TItem>, 'resolve' | 'isLine'> | undefined;
  findOperator(
    code: string,
  ): Pick<AutomationRulesEngineOperatorDeclaration, 'evaluate'> | undefined;
  findAction(
    code: string,
  ): Pick<AutomationRulesEngineActionDeclaration<TItem>, 'execute'> | undefined;
  /** Runs `callback` in a savepoint: a throw rolls back to it and is rethrown. */
  runInSavepoint<T>(callback: (savepointOptions: RepositoryOptions) => Promise<T>): Promise<T>;
}

const byRowId = <T extends { rowId: number }>(a: T, b: T): number => a.rowId - b.rowId;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

/**
 * The run's almanac (design D2/D6): memoises each resolved fact, value or failure, until `clear`.
 * Concurrent readers of one field share the same resolution.
 */
function createAlmanac(read: (fieldCode: string) => unknown) {
  const memo = new Map<string, Promise<unknown>>();

  return {
    get(fieldCode: string): Promise<unknown> {
      let fact = memo.get(fieldCode);

      if (!fact) {
        fact = Promise.resolve().then(() => read(fieldCode));
        memo.set(fieldCode, fact);
      }

      return fact;
    },
    clear(): void {
      memo.clear();
    },
  };
}

/**
 * Evaluation algorithm of the rules engine (design D6/D7), free of Nest and of the database so it is
 * unit-tested directly. COLLECT in rule order: rules are taken one at a time by ascending priority
 * (ties by `rowId`); every condition of a rule is evaluated; a matching rule runs its actions one
 * at a time, each in its own savepoint, before the next rule is looked at. The almanac is cleared
 * after every rule that executed an action, so later rules see the persisted effects. Single pass:
 * a rule already evaluated is never evaluated again.
 *
 * The collection ends at the first MATCHED rule flagged `isStopsEvaluation`: it runs its actions,
 * whatever their outcome and even with none, and no later rule is evaluated or reported;
 * `stoppedAtRuleId` names it (`null` when nothing stopped). A flagged rule that does not match, or
 * whose condition errors, stops nothing.
 *
 * A condition on a line field holds when SOME position of the resolved list satisfies its operator;
 * every condition applies the quantifier on its own, so two of them need not match on the same
 * position. A line field that does not resolve to a list is an error, never a guessed result.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-027 (cumulative collection, cut at the first matched rule flagged
 * to stop)
 * @rule BR-AUTOMATION-RULES-ENGINE-018 (line fields are evaluated per position)
 * @rule BR-AUTOMATION-RULES-ENGINE-002 (the quantifier lives inside one condition; a rule still
 * needs every condition held)
 * @rule BR-AUTOMATION-RULES-ENGINE-005 (explicit error outcomes, incl. `LINE_FACT_NOT_A_LIST`)
 */
export async function automationRulesEngineRun<TItem extends { id: string }>(
  input: AutomationRulesEngineRunInput<TItem>,
): Promise<AutomationRulesEngineEvaluationResult> {
  const { entityType, item, options } = input;

  const almanac = createAlmanac((fieldCode) => {
    const field = input.findField(fieldCode);

    if (!field) {
      throw new Error(`Field "${fieldCode}" is not registered for entity "${entityType}"`);
    }

    return field.resolve(item, options);
  });
  const facts = { get: (fieldCode: string) => almanac.get(fieldCode) };

  const evaluateCondition = async (
    condition: AutomationRulesEngineRunCondition,
  ): Promise<AutomationRulesEngineConditionResult> => {
    const base = {
      conditionId: condition.id,
      fieldCode: condition.fieldCode,
      operatorCode: condition.operatorCode,
      value: condition.value,
      values: condition.values,
    };
    const failure = (error: AutomationRulesEngineError): AutomationRulesEngineConditionResult => ({
      ...base,
      outcome: 'error',
      error,
    });

    const field = input.findField(condition.fieldCode);

    if (!field) {
      return failure({
        code: 'FIELD_NOT_REGISTERED',
        message: `Field "${condition.fieldCode}" is not registered for entity "${entityType}"`,
      });
    }

    const operator = input.findOperator(condition.operatorCode);

    if (!operator) {
      return failure({
        code: 'OPERATOR_NOT_REGISTERED',
        message: `Operator "${condition.operatorCode}" is not registered`,
      });
    }

    let fact: unknown;

    try {
      fact = await almanac.get(condition.fieldCode);
    } catch (error) {
      return failure({
        code: 'FACT_RESOLUTION_FAILED',
        message: `Field "${condition.fieldCode}" could not be resolved: ${messageOf(error)}`,
      });
    }

    const operand = { value: condition.value, values: condition.values };

    if (field.isLine) {
      if (!Array.isArray(fact)) {
        return failure({
          code: 'LINE_FACT_NOT_A_LIST',
          message: `Line field "${condition.fieldCode}" of entity "${entityType}" must resolve to a list`,
        });
      }

      return {
        ...base,
        fact,
        outcome: fact.some((position) => operator.evaluate(position, operand))
          ? 'held'
          : 'not-held',
      };
    }

    return {
      ...base,
      fact,
      outcome: operator.evaluate(fact, operand) ? 'held' : 'not-held',
    };
  };

  /** `ranAction` tells whether a handler actually executed (an unregistered type did not). */
  const runActions = async (
    actions: AutomationRulesEngineRunAction[],
  ): Promise<{ results: AutomationRulesEngineActionResult[]; ranAction: boolean }> => {
    const results: AutomationRulesEngineActionResult[] = [];
    let ranAction = false;

    for (const action of [...actions].sort((a, b) => a.sort - b.sort || byRowId(a, b))) {
      const base = {
        actionId: action.id,
        actionTypeCode: action.actionTypeCode,
        sort: action.sort,
        parameters: action.parameters,
      };
      const handler = input.findAction(action.actionTypeCode);

      if (!handler) {
        results.push({
          ...base,
          status: 'failed',
          error: {
            code: 'ACTION_TYPE_NOT_REGISTERED',
            message: `Action type "${action.actionTypeCode}" is not registered for entity "${entityType}"`,
          },
        });
        continue;
      }

      ranAction = true;

      try {
        const output = await input.runInSavepoint((savepointOptions) =>
          handler.execute({
            entityType,
            item,
            parameters: action.parameters,
            options: savepointOptions,
            facts,
          }),
        );

        results.push({ ...base, status: 'succeeded', ...(output ? { output } : {}) });
      } catch (error) {
        results.push({
          ...base,
          status: 'failed',
          error: { code: 'ACTION_FAILED', message: messageOf(error) },
        });
      }
    }

    return { results, ranAction };
  };

  const rules: AutomationRulesEngineRuleResult[] = [];
  let stoppedAtRuleId: string | null = null;

  for (const rule of [...input.rules].sort((a, b) => a.priority - b.priority || byRowId(a, b))) {
    const conditions: AutomationRulesEngineConditionResult[] = [];

    for (const condition of [...rule.conditions].sort(byRowId)) {
      conditions.push(await evaluateCondition(condition));
    }

    const isMatched = conditions.every((condition) => condition.outcome === 'held');
    let actions: AutomationRulesEngineActionResult[] = [];

    if (isMatched) {
      const executed = await runActions(rule.actions);

      actions = executed.results;

      // Whether the action succeeded or failed, what the next rule reads may have changed.
      if (executed.ranAction) {
        almanac.clear();
      }
    }

    rules.push({
      ruleId: rule.id,
      ruleName: rule.name,
      priority: rule.priority,
      isMatched,
      conditions,
      actions,
    });

    if (isMatched && rule.isStopsEvaluation) {
      stoppedAtRuleId = rule.id;
      break;
    }
  }

  return { entityType, itemId: item.id, rules, stoppedAtRuleId };
}
