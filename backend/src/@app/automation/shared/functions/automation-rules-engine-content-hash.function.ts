import { createHash } from 'node:crypto';
import type {
  AutomationRulesEngineRunAction,
  AutomationRulesEngineRunCondition,
  AutomationRulesEngineRunRule,
} from './automation-rules-engine-run.function.js';

/** JSON with object keys sorted recursively, so equal content serializes to equal text. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(',')}]`;
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`);

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value) ?? 'null';
}

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const conditionForm = (condition: AutomationRulesEngineRunCondition): string =>
  canonical({
    fieldCode: condition.fieldCode,
    operatorCode: condition.operatorCode,
    value: condition.value,
    values: condition.values,
  });

const actionForm = (action: AutomationRulesEngineRunAction): string =>
  canonical({
    actionTypeCode: action.actionTypeCode,
    sort: action.sort,
    parameters: action.parameters,
  });

/**
 * SHA-256 (hex) of the content of the active rules an evaluation loaded: the identity of the
 * decision table that ran, with no version to store. Row ids of conditions and actions are left out
 * because every save of a definition recreates them, and so is the rule name because renaming
 * changes no behavior; a rule's conditions are a conjunction, so their order carries no meaning.
 * Action order does: it is part of each action's `sort`. A rule contributes its evaluation rank
 * (position in the run's order: `priority`, then `rowId`) and not its `priority`, because priorities
 * are renumbered across inactive rows and the number alone changes no behavior.
 */
export function automationRulesEngineContentHash(
  rules: readonly AutomationRulesEngineRunRule[],
): string {
  const rankById = new Map(
    [...rules]
      .sort((a, b) => a.priority - b.priority || a.rowId - b.rowId)
      .map((rule, rank) => [rule.id, rank] as const),
  );
  const form = [...rules]
    .sort((a, b) => compareText(a.id, b.id))
    .map((rule) => ({
      id: rule.id,
      definitionId: rule.definitionId,
      definitionRowId: rule.definitionRowId,
      rank: rankById.get(rule.id),
      isStopsEvaluation: rule.isStopsEvaluation,
      conditions: rule.conditions.map(conditionForm).sort(compareText),
      actions: [...rule.actions]
        .sort((a, b) => a.sort - b.sort || compareText(actionForm(a), actionForm(b)))
        .map(actionForm),
    }));

  return createHash('sha256').update(canonical(form)).digest('hex');
}
