import type { AutomationRulesEngineDefinition, AutomationRulesEngineRule } from '@api/graphql.js';
import type {
  AutomationRulesEnginePersistedDefinition,
  AutomationRulesEnginePersistedRule,
} from './automation-rules-engine-definition.types.js';

/**
 * Flattens a definition read with its relations (`columns`, `rows` and their `cells`) into the
 * persisted shape the pure functions of the decision tables read. A relation the query did not
 * load reads as empty.
 */
export function automationRulesEngineToPersistedDefinition(
  definition: AutomationRulesEngineDefinition,
): AutomationRulesEnginePersistedDefinition {
  return {
    id: definition.id,
    entityId: definition.entityId,
    name: definition.name,
    description: definition.description ?? null,
    sort: definition.sort,
    columns: (definition.columns ?? []).map((column) => ({
      id: column!.id,
      kind: column!.kind,
      sort: column!.sort,
      fieldId: column!.fieldId ?? null,
      operatorId: column!.operatorId ?? null,
      actionTypeId: column!.actionTypeId ?? null,
      allowedValues: column!.allowedValues ?? null,
    })),
    rows: (definition.rows ?? []).map((row) => ({
      id: row!.id,
      sort: row!.sort,
      isActive: row!.isActive,
      isStopsEvaluation: row!.isStopsEvaluation,
      cells: (row!.cells ?? []).map((cell) => ({
        id: cell!.id,
        columnId: cell!.columnId,
        value: cell!.value ?? null,
        values: cell!.values ?? null,
        parameters: cell!.parameters ?? null,
      })),
    })),
  };
}

/** The generated rules read with `conditions` and `actions`, reduced to what a save recreates. */
export function automationRulesEngineToPersistedRules(
  rules: AutomationRulesEngineRule[],
): AutomationRulesEnginePersistedRule[] {
  return rules.map((rule) => ({
    id: rule.id,
    definitionRowId: rule.definitionRowId,
    name: rule.name,
    priority: rule.priority,
    isActive: rule.isActive,
    isStopsEvaluation: rule.isStopsEvaluation,
    conditionIds: (rule.conditions ?? []).map((condition) => condition!.id),
    actionIds: (rule.actions ?? []).map((action) => action!.id),
  }));
}
