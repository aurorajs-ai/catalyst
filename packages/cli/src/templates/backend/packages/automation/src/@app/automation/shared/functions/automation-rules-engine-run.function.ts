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
  /** Decision table the rule was generated from; copied into the rule result. */
  definitionId: string;
  /** Row of that table the rule was generated from; copied into the rule result. */
  definitionRowId: string;
  name: string;
  priority: number;
  /** A matched rule with this flag ends the collection: the actions of the rules collected up to it still apply. */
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
  ): Pick<AutomationRulesEngineActionDeclaration<TItem>, 'execute' | 'excludes'> | undefined;
  /** Runs `callback` in a savepoint: a throw rolls back to it and is rethrown. */
  runInSavepoint<T>(callback: (savepointOptions: RepositoryOptions) => Promise<T>): Promise<T>;
}

const byRowId = <T extends { rowId: number }>(a: T, b: T): number => a.rowId - b.rowId;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

/**
 * The step's almanac (design D2/D6): memoises each fact, value or failure, on its FIRST read and
 * never clears it, so a field a condition read is frozen for every later reader. Nothing is
 * pre-resolved: a field first read by an action during APPLY resolves at that moment, against the
 * run's options, so it sees the effects of the actions applied before it in the step. Concurrent
 * readers of one field share the same resolution.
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
    /**
     * Every fact resolved so far, by field code. A rejected resolution is absent (its conditions
     * already carry the failure); `undefined` becomes `null` so the key survives JSON.
     *
     * @rule BR-AUTOMATION-RULES-ENGINE-035 (the facts of the step are what the decision records)
     */
    async settled(): Promise<Record<string, unknown>> {
      const entries = await Promise.all(
        [...memo].map(async ([fieldCode, fact]) => {
          try {
            return [[fieldCode, (await fact) ?? null] as const];
          } catch {
            return [];
          }
        }),
      );

      return Object.fromEntries(entries.flat());
    },
  };
}

/**
 * Evaluation algorithm of the rules engine (design D6/D7), free of Nest and of the database so it is
 * unit-tested directly. One call is one step with two phases. COLLECT: rules are taken by ascending
 * priority (ties by `rowId`) and every condition of each is evaluated against one frozen view of the
 * facts (the almanac is never cleared and no action runs), so no condition sees the effect of an
 * action of the same step. APPLY: the actions of the collected rules run in collection order, each
 * in its own savepoint, except the actions a declared `excludes` removes (decided on the collection
 * alone, before the first action runs, so the outcome of the excluding action is irrelevant; the
 * engine infers no exclusion). Single pass: a rule already evaluated is never evaluated again.
 *
 * The collection ends at the first MATCHED rule flagged `isStopsEvaluation`: that rule is collected
 * (its actions apply, whatever their outcome and even with none) and no later rule is evaluated or
 * reported; `stoppedAtRuleId` names it (`null` when nothing stopped). A flagged rule that does not
 * match, or whose condition errors, stops nothing.
 *
 * A condition on a line field holds when SOME position of the resolved list satisfies its operator;
 * every condition applies the quantifier on its own, so two of them need not match on the same
 * position. A line field that does not resolve to a list is an error, never a guessed result.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-027 (collection, then apply: rules are collected cumulatively and
 * the collection is cut at the first matched rule flagged to stop; the actions of every collected
 * rule then apply)
 * @rule BR-AUTOMATION-RULES-ENGINE-018 (line fields are evaluated per position)
 * @rule BR-AUTOMATION-RULES-ENGINE-004 (each applied action in its own savepoint; a failure does
 * not stop the others)
 * @rule BR-AUTOMATION-RULES-ENGINE-032 (one call is one step: collect over memoised facts that are
 * never cleared, then apply; no condition sees an action of the same step; a rule still needs every
 * condition held and the quantifier lives inside one condition)
 * @rule BR-AUTOMATION-RULES-ENGINE-033 (declared `excludes` removes an action by the collection
 * alone; the engine infers no exclusion)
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
        outcome: fact.some((position) => operator.evaluate(position, operand))
          ? 'held'
          : 'not-held',
      };
    }

    return {
      ...base,
      outcome: operator.evaluate(fact, operand) ? 'held' : 'not-held',
    };
  };

  /** Applies one collected action in its own savepoint; a throw is rolled back and reported. */
  const applyAction = async (
    action: AutomationRulesEngineRunAction,
  ): Promise<AutomationRulesEngineActionResult> => {
    const base = {
      actionId: action.id,
      actionTypeCode: action.actionTypeCode,
      sort: action.sort,
      parameters: action.parameters,
    };
    const handler = input.findAction(action.actionTypeCode);

    if (!handler) {
      return {
        ...base,
        status: 'failed',
        error: {
          code: 'ACTION_TYPE_NOT_REGISTERED',
          message: `Action type "${action.actionTypeCode}" is not registered for entity "${entityType}"`,
        },
      };
    }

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

      return { ...base, status: 'succeeded', ...(output ? { output } : {}) };
    } catch (error) {
      return {
        ...base,
        status: 'failed',
        error: { code: 'ACTION_FAILED', message: messageOf(error) },
      };
    }
  };

  /**
   * Message of the action excluded by the other collected actions its declaration names, or
   * `undefined` when none applies. Two actions of one type never exclude each other through it.
   */
  const exclusionMessageOf = (
    action: AutomationRulesEngineRunAction,
    collectedActions: readonly {
      action: AutomationRulesEngineRunAction;
      rule: AutomationRulesEngineRunRule;
    }[],
  ): string | undefined => {
    const excludes = input.findAction(action.actionTypeCode)?.excludes;

    if (!excludes?.length) {
      return undefined;
    }

    const excluders = collectedActions.filter((other) =>
      excludes.includes(other.action.actionTypeCode),
    );

    if (!excluders.length) {
      return undefined;
    }

    return `Action "${action.actionTypeCode}" is excluded by ${excluders
      .map(
        ({ action: other, rule }) =>
          `"${other.actionTypeCode}" of rule "${rule.name}" (${rule.id})`,
      )
      .join(', ')}`;
  };

  const collected: {
    rule: AutomationRulesEngineRunRule;
    result: AutomationRulesEngineRuleResult;
  }[] = [];
  let stoppedAtRuleId: string | null = null;

  for (const rule of [...input.rules].sort((a, b) => a.priority - b.priority || byRowId(a, b))) {
    const conditions: AutomationRulesEngineConditionResult[] = [];

    for (const condition of [...rule.conditions].sort(byRowId)) {
      conditions.push(await evaluateCondition(condition));
    }

    const isMatched = conditions.every((condition) => condition.outcome === 'held');

    collected.push({
      rule,
      result: {
        ruleId: rule.id,
        definitionId: rule.definitionId,
        definitionRowId: rule.definitionRowId,
        ruleName: rule.name,
        priority: rule.priority,
        isMatched,
        conditions,
        actions: [],
      },
    });

    if (isMatched && rule.isStopsEvaluation) {
      stoppedAtRuleId = rule.id;
      break;
    }
  }

  const collectedActions = collected
    .filter(({ result }) => result.isMatched)
    .flatMap(({ rule }) => rule.actions.map((action) => ({ action, rule })));

  for (const { rule, result } of collected) {
    if (!result.isMatched) {
      continue;
    }

    for (const action of [...rule.actions].sort((a, b) => a.sort - b.sort || byRowId(a, b))) {
      const exclusionMessage = exclusionMessageOf(action, collectedActions);

      result.actions.push(
        exclusionMessage
          ? {
              actionId: action.id,
              actionTypeCode: action.actionTypeCode,
              sort: action.sort,
              parameters: action.parameters,
              status: 'excluded',
              error: { code: 'ACTION_EXCLUDED', message: exclusionMessage },
            }
          : await applyAction(action),
      );
    }
  }

  return {
    entityType,
    itemId: item.id,
    facts: await almanac.settled(),
    rules: collected.map(({ result }) => result),
    stoppedAtRuleId,
  };
}
